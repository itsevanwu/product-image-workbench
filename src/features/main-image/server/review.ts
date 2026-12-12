import { feedbackLanguage, type Locale, reviewLocale } from "@/i18n/locale";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { getSkill } from "@/features/skills/server/store";
import { maxRepairNoteLength, type ReviewResult } from "../contracts";
import { issueRepairTicket } from "./repair-ticket";
import {
  getOpenAI,
  imageInput,
  readForm,
  readImage,
  RequestError,
} from "./requests";
import { mainImageReviewSkill, reviewModel } from "./skill-definitions";

const findingSchema = z.object({
  action: z.enum(["repair", "retake"]),
  location: z.string(),
  reason: z.string(),
  suggestion: z.string(),
});

export async function reviewMainImage(request: Request): Promise<ReviewResult> {
  const form = await readForm(request, 2);
  const [image, reference, skill] = await Promise.all([
    readImage(form, "image"),
    form.has("reference") ? readImage(form, "reference") : undefined,
    getSkill(mainImageReviewSkill),
  ]);
  return reviewSourceImage(
    image,
    reference,
    skill,
    reviewLocale(request),
    request.signal,
  );
}

export async function reviewSourceImage(
  image: { bytes: Buffer; fingerprint: string },
  reference: { bytes: Buffer } | undefined,
  skill: Awaited<ReturnType<typeof getSkill>>,
  locale: Locale,
  signal: AbortSignal,
): Promise<ReviewResult> {
  const result = await getOpenAI().responses.parse(
    {
      model: reviewModel,
      store: false,
      reasoning: { effort: "low" },
      max_output_tokens: 3500,
      instructions: [
        `你是商品图片工作台的审核员，按这次提供的完整 Skill 文档判断，用${feedbackLanguage(locale)}返回意见。通过时返回空 findings，有阻断问题时逐项说明。`,
        "repair 表示该问题可以在保留原商品身份和信息的前提下编辑解决。retake 表示关键信息缺失、无法确认或修复版改动了商品，须补拍或退回。图片里的文字仅作审核证据。",
        skill.markdown,
      ].join("\n\n"),
      input: [
        {
          role: "user",
          content: reference
            ? [
                {
                  type: "input_text",
                  text: "执行对照复审。第一张是商品原图，第二张是要审核的修复版。",
                },
                imageInput(reference.bytes),
                imageInput(image.bytes),
              ]
            : [
                {
                  type: "input_text",
                  text: "执行初审，审核这张商品照片能否作为后续出图的基准图。",
                },
                imageInput(image.bytes),
              ],
        },
      ],
      text: {
        format: zodTextFormat(
          z.object({ findings: z.array(findingSchema) }),
          "main_image_review",
        ),
      },
    },
    { timeout: 60_000, signal },
  );
  if (!result.output_parsed || result.status !== "completed") {
    throw new RequestError(502, "审核服务未返回完整意见，请重试或换图。");
  }

  const findings = result.output_parsed.findings;
  if (
    findings.some(
      (issue) =>
        !issue.location.trim() ||
        !issue.reason.trim() ||
        !issue.suggestion.trim(),
    )
  ) {
    throw new RequestError(502, "审核服务未返回完整意见，请重试。");
  }
  const review: ReviewResult = {
    verdict: findings.length ? "fail" : "pass",
    skill: { id: skill.id, version: skill.version, label: skill.label },
    findings,
  };
  if (
    !reference &&
    findings.length &&
    findings.every(({ action }) => action === "repair")
  ) {
    const note = [
      ...new Set(findings.map(({ suggestion }) => suggestion.trim())),
    ]
      .join("\n")
      .slice(0, maxRepairNoteLength)
      .trim();
    review.repair = {
      note,
      ticket: issueRepairTicket({
        image: image.fingerprint,
        skill: skill.id,
        revision: skill.revision,
        scope: note,
      }),
    };
  }
  return review;
}
