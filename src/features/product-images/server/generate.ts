import { reviewLocale } from "@/i18n/locale";
import { toFile } from "openai";
import { renderProductImage } from "./render";
import {
  errorResponse,
  getOpenAI,
  RequestError,
  readForm,
  readImage,
} from "@/features/main-image/server/requests";
import { getSkill } from "@/features/skills/server/store";
import type { GenerationEvent } from "../contracts";
import { finalReviewOperation, reviewProductImage } from "./review";
import { productImageReviewSkill } from "./skill-definitions";
import { imageSkillSummary, listGenerationSkills } from "./skills";

const operation = "生成商品图";
export async function generateProductImages(request: Request) {
  const form = await readForm(request, 1);
  const skillIds = form.getAll("skillId");
  const retryId = skillIds[0];
  if (
    skillIds.length > 1 ||
    (retryId !== undefined && (typeof retryId !== "string" || !retryId))
  ) {
    throw new RequestError(400, "请选择有效的生成 Skill。");
  }
  const [source, catalog] = await Promise.all([
    readImage(form, "image"),
    listGenerationSkills(),
  ]);
  const skills = catalog.filter(
    (skill) => skill.enabled && (!retryId || skill.id === retryId),
  );
  if (skills.length === 0) {
    throw new RequestError(
      409,
      retryId
        ? "这个 Skill 已停用，请刷新后再试。"
        : "请先启用至少一个生成 Skill。",
    );
  }

  const openAI = getOpenAI(operation);
  const [image, reviewSkill] = await Promise.all([
    toFile(source.bytes, "source.webp", { type: "image/webp" }),
    getSkill(productImageReviewSkill).catch(async (error: unknown) => {
      const response = errorResponse(error, finalReviewOperation);
      return (await response.json()) as { error: string };
    }),
  ]);
  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();
  const disconnected = new AbortController();
  const signal = AbortSignal.any([request.signal, disconnected.signal]);
  const encoder = new TextEncoder();

  void writer.closed.catch(() => disconnected.abort());
  signal.addEventListener(
    "abort",
    () => {
      void writer.abort(signal.reason).catch(() => undefined);
    },
    { once: true },
  );

  function send(event: GenerationEvent) {
    return writer.write(encoder.encode(`${JSON.stringify(event)}\n`));
  }

  const tasks = skills.values();
  async function generateEach() {
    for (const skill of tasks) {
      if (signal.aborted) return;
      let candidate: { image: string; bytes: Buffer };
      try {
        const bytes = await renderProductImage(openAI, image, skill, signal);
        candidate = { image: bytes.toString("base64"), bytes };
      } catch (error) {
        if (signal.aborted) return;
        const { error: message } = (await errorResponse(
          error,
          operation,
        ).json()) as { error: string };
        await send({ type: "error", id: skill.id, message });
        continue;
      }

      await send({ type: "result", id: skill.id, image: candidate.image });
      if (signal.aborted) return;
      if ("error" in reviewSkill) {
        await send({
          type: "review-error",
          id: skill.id,
          message: reviewSkill.error,
        });
        continue;
      }

      let outcome: GenerationEvent;
      try {
        const review = await reviewProductImage({
          openAI,
          source: source.bytes,
          candidate: candidate.bytes,
          generation: skill,
          locale: reviewLocale(request),
          skill: reviewSkill,
          signal,
        });
        outcome = { type: "review", id: skill.id, review };
      } catch (error) {
        if (signal.aborted) return;
        const response = errorResponse(error, finalReviewOperation);
        const { error: message } = (await response.json()) as { error: string };
        outcome = { type: "review-error", id: skill.id, message };
      }
      await send(outcome);
    }
  }

  async function run() {
    // Keep the reverse proxy connection open during generation and review.
    const heartbeat = setInterval(() => {
      if (!signal.aborted && (writer.desiredSize ?? 0) > 0) {
        void send({ type: "heartbeat" }).catch(() => disconnected.abort());
      }
    }, 15_000);
    try {
      signal.throwIfAborted();
      await send({ type: "start", skills: skills.map(imageSkillSummary) });
      await Promise.all([generateEach(), generateEach()]);
      if (!signal.aborted) {
        await send({ type: "done" });
        await writer.close();
      }
    } finally {
      clearInterval(heartbeat);
    }
  }

  void run().catch(() => disconnected.abort());
  return new Response(stream.readable, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
