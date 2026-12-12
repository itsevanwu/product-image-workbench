import type { Locale } from "@/i18n/locale";
import { randomUUID } from "node:crypto";
import { toFile } from "openai";
import {
  errorResponse,
  getOpenAI,
} from "@/features/main-image/server/requests";
import type { GenerationSkill } from "@/features/product-images/contracts";
import { renderProductImage } from "@/features/product-images/server/render";
import { reviewProductImage } from "@/features/product-images/server/review";
import { productImageReviewSkill } from "@/features/product-images/server/skill-definitions";
import { getSkill } from "@/features/skills/server/store";
import { transaction } from "./db";
import { hasWorkerSlot } from "./capacity";
import { lockProject, touch } from "./read";

type OutputJob = {
  skill_id: string;
  review_locale: Locale;
  skill: GenerationSkill;
  image: Buffer | null;
  source: Buffer;
  original: Buffer;
};
async function claimOutput(id: string, token: string) {
  return transaction(async (c) => {
    if (!(await hasWorkerSlot(c))) return undefined;
    await lockProject(c, id);
    const {
      rows: [job],
    } = await c.query<OutputJob>(
      `WITH target AS (
      SELECT skill_id FROM workflow_output WHERE project_id=$1 AND status='queued'
      AND (SELECT count(*) FROM workflow_output WHERE project_id=$1 AND worker_token IS NOT NULL)<2
      ORDER BY created_at,skill_id LIMIT 1
    ) UPDATE workflow_output o SET worker_token=$2,lease_until=now()+interval '5 minutes',
      status=CASE WHEN o.image IS NULL THEN 'generating' ELSE 'reviewing' END
      FROM target t,workflow_project p WHERE o.project_id=$1 AND o.skill_id=t.skill_id AND p.id=$1
      RETURNING o.skill_id,o.skill,o.image,o.review_locale,coalesce(p.base_image,p.source_image) AS source,p.source_image AS original`,
      [id, token],
    );
    return job;
  });
}
async function checkpoint(
  id: string,
  key: string,
  token: string,
  fields: string,
  args: unknown[],
) {
  return transaction(async (c) => {
    await lockProject(c, id);
    const result = await c.query(
      `UPDATE workflow_output SET ${fields} WHERE project_id=$1 AND skill_id=$2 AND worker_token=$3`,
      [id, key, token, ...args],
    );
    if (result.rowCount) await touch(c, id);
    return Boolean(result.rowCount);
  });
}
async function processOutput(id: string, token: string, job: OutputJob) {
  const key = job.skill_id;
  let candidate = job.image;
  try {
    const openAI = getOpenAI();
    if (!candidate) {
      const image = await toFile(job.source, "source.webp", {
        type: "image/webp",
      });
      candidate = await renderProductImage(
        openAI,
        image,
        job.skill,
        AbortSignal.timeout(210_000),
      );
      if (
        !(await checkpoint(
          id,
          key,
          token,
          "image=$4,status='reviewing',lease_until=now()+interval '5 minutes'",
          [candidate],
        ))
      )
        return;
    }
    const review = await reviewProductImage({
      openAI,
      source: job.original,
      candidate,
      generation: job.skill,
      locale: job.review_locale,
      skill: await getSkill(productImageReviewSkill),
      signal: AbortSignal.timeout(75_000),
    });
    await checkpoint(
      id,
      key,
      token,
      "review=$4,status='reviewed',worker_token=NULL,lease_until=NULL",
      [review],
    );
  } catch (err) {
    const { error } = await errorResponse(
      err,
      candidate ? "成片审核" : "生成商品图",
    ).json();
    await checkpoint(
      id,
      key,
      token,
      "error=$4,status=CASE WHEN image IS NULL THEN 'generation-error' ELSE 'review-error' END,worker_token=NULL,lease_until=NULL",
      [error],
    );
  }
}
export async function drainOutputs(
  id: string,
  maxPerLane = Number.POSITIVE_INFINITY,
) {
  async function runOneLane() {
    for (let i = 0; i < maxPerLane; i++) {
      const token = randomUUID();
      const job = await claimOutput(id, token);
      if (!job) return;
      await processOutput(id, token, job);
    }
  }
  await Promise.all([runOneLane(), runOneLane()]);
}
