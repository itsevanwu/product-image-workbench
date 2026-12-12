import type { Locale } from "@/i18n/locale";
import { randomUUID } from "node:crypto";
import { reviewSourceImage } from "@/features/main-image/server/review";
import { repairSourceImage } from "@/features/main-image/server/repair";
import {
  mainImageReviewSkill,
  mainImageRepairSkill,
} from "@/features/main-image/server/skill-definitions";
import { getSkill } from "@/features/skills/server/store";
import { errorResponse } from "@/features/main-image/server/requests";
import { db, transaction } from "./db";
import { hasWorkerSlot } from "./capacity";

export async function processSource(id: string) {
  const token = randomUUID();
  const job = await transaction(async (client) => {
    if (!(await hasWorkerSlot(client))) return null;
    const {
      rows: [job],
    } = await client.query<{
      source_status: "reviewing" | "repairing";
      source_image: Buffer;
      review_locale: Locale;
      base_image: Buffer | null;
      repair_note: string | null;
      requested_note: string | null;
    }>(
      `UPDATE workflow_project SET worker_token=$2,lease_until=now()+interval '5 minutes'
    WHERE id=$1 AND worker_token IS NULL AND source_status IN ('reviewing','repairing')
    RETURNING source_status,source_image,base_image,repair_note,requested_note,review_locale`,
      [id, token],
    );
    return job;
  });
  if (!job) return;
  const repairing = job.source_status === "repairing";
  const signal = AbortSignal.timeout(255_000);
  try {
    if (repairing) {
      const skill = await getSkill(mainImageRepairSkill);
      const bytes = await repairSourceImage(
        job.source_image,
        job.repair_note || "",
        job.requested_note || "",
        skill.markdown,
        job.review_locale,
        signal,
      );
      await db().query(
        `UPDATE workflow_project SET base_image=$3,source_status='repaired',worker_token=NULL,lease_until=NULL,
        previous_status=NULL,requested_note=NULL,source_error=NULL,updated_at=now() WHERE id=$1 AND worker_token=$2`,
        [id, token, bytes],
      );
    } else {
      const skill = await getSkill(mainImageReviewSkill);
      const result = await reviewSourceImage(
        { bytes: job.base_image ?? job.source_image, fingerprint: id },
        job.base_image ? { bytes: job.source_image } : undefined,
        skill,
        job.review_locale,
        signal,
      );
      const { repair, ...review } = result;
      await db().query(
        `UPDATE workflow_project SET source_review=$3,repair_note=$4,source_status=$5,source_error=NULL,
        previous_status=NULL,requested_note=NULL,worker_token=NULL,lease_until=NULL,updated_at=now()
        WHERE id=$1 AND worker_token=$2`,
        [
          id,
          token,
          review,
          repair?.note ?? null,
          review.verdict === "pass"
            ? "ready"
            : repair
              ? "repairable"
              : "retake",
        ],
      );
    }
  } catch (error) {
    const { error: message } = await errorResponse(
      error,
      repairing ? "修复" : "审核",
    ).json();
    await db().query(
      `UPDATE workflow_project SET source_status=previous_status,source_error=$3,previous_status=NULL,
      requested_note=NULL,worker_token=NULL,lease_until=NULL,updated_at=now() WHERE id=$1 AND worker_token=$2`,
      [id, token, message],
    );
  }
}
