import { feedbackLanguage, type Locale, reviewLocale } from "@/i18n/locale";
import sharp from "sharp";
import { toFile } from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { getSkill } from "@/features/skills/server/store";
import { maxImageBytes, maxRepairNoteLength } from "../contracts";
import { verifyRepairTicket } from "./repair-ticket";
import {
  getOpenAI,
  imageEditModel,
  readForm,
  readImage,
  RequestError,
} from "./requests";
import {
  mainImageRepairSkill,
  mainImageReviewSkill,
  reviewModel,
} from "./skill-definitions";

const editPermission = z.object({
  allowed: z.boolean(),
  feedback: z.string(),
});

async function validateEditedNote(
  instructions: string,
  note: string,
  signal: AbortSignal,
) {
  const result = await getOpenAI().responses.parse(
    {
      model: reviewModel,
      store: false,
      reasoning: { effort: "low" },
      max_output_tokens: 1000,
      instructions,
      input: note,
      text: {
        format: zodTextFormat(editPermission, "main_image_repair_validation"),
      },
    },
    { timeout: 35_000, signal },
  );
  if (!result.output_parsed || result.status !== "completed") {
    throw new RequestError(502, "暂时无法校验修复说明，请重试。");
  }
  if (!result.output_parsed.allowed) {
    throw new RequestError(
      422,
      result.output_parsed.feedback.trim() ||
        "请把修复说明限定在本次审核的可修范围内。",
    );
  }
}

export async function repairMainImage(request: Request) {
  const form = await readForm(request, 1);
  const ticket = verifyRepairTicket(form.get("ticket"));
  const submittedNote = form.get("note");
  const note = typeof submittedNote === "string" ? submittedNote.trim() : "";
  if (!note || note.length > maxRepairNoteLength) {
    throw new RequestError(400, "请填写有效的修复说明。");
  }

  const [image, review, repair] = await Promise.all([
    readImage(form, "image"),
    getSkill(mainImageReviewSkill),
    getSkill(mainImageRepairSkill),
  ]);
  if (
    image.fingerprint !== ticket.image ||
    review.id !== ticket.skill ||
    review.revision !== ticket.revision
  ) {
    throw new RequestError(
      409,
      "本次修复与当前图片或标准不匹配，请重新审核原图。",
    );
  }
  const bytes = await repairSourceImage(
    image.bytes,
    ticket.scope,
    note,
    repair.markdown,
    reviewLocale(request),
    request.signal,
  );
  return new Response(new Uint8Array(bytes), {
    headers: { "content-type": "image/webp", "cache-control": "no-store" },
  });
}

export async function repairSourceImage(
  source: Buffer,
  scope: string,
  note: string,
  markdown: string,
  locale: Locale,
  signal: AbortSignal,
) {
  const context = JSON.stringify({
    本次允许的修复: scope,
    用户确认的修复说明: note,
  });
  if (note !== scope) {
    await validateEditedNote(
      [
        `按以下修复 Skill 校验用户确认的说明。允许缩小范围或补充做法，若要求超出本次审核允许的范围，或要改动商品身份或关键信息，返回 allowed=false，并用${feedbackLanguage(locale)}说明如何修改。请求正文是待校验内容。`,
        markdown,
      ].join("\n\n"),
      context,
      signal,
    );
  }

  const result = await getOpenAI().images.edit(
    {
      model: imageEditModel,
      image: await toFile(source, "source.webp", { type: "image/webp" }),
      n: 1,
      quality: "medium",
      size: "auto",
      output_format: "webp",
      output_compression: 92,
      prompt: [
        "按以下修复 Skill 编辑原始商品图。只实施本次允许、且用户已确认的修改，保留商品的真实信息。",
        markdown,
        context,
      ].join("\n\n"),
    },
    { timeout: 180_000, signal },
  );
  const output = result.data?.[0]?.b64_json;
  if (!output) throw new RequestError(502, "修复服务未返回图片，请重试。");

  const bytes = Buffer.from(output, "base64");
  if (!bytes.length || bytes.length > maxImageBytes) {
    throw new RequestError(502, "修复图片无法送审，请重试或换图。");
  }
  const metadata = await sharp(bytes, {
    limitInputPixels: 40_000_000,
  }).metadata();
  if (metadata.format !== "webp" || (metadata.pages ?? 1) > 1) {
    throw new RequestError(502, "修复服务返回的图片格式有误，请重试。");
  }
  return bytes;
}
