import type { Locale } from "@/i18n/locale";
import { getOpenAI, RequestError } from "@/features/main-image/server/requests";
import { listGenerationSkills } from "@/features/product-images/server/skills";
import type { ProjectAction } from "../contracts";
import { transaction } from "./db";
import { detail, lockProject, recoverExpired, touch } from "./read";

function conflict(message: string): never {
  throw new RequestError(409, message);
}
export async function applyAction(
  id: string,
  hash: string,
  action: ProjectAction,
  locale: Locale,
) {
  const catalog =
    action.action === "generate" ? await listGenerationSkills() : [];
  return transaction(async (client) => {
    await lockProject(client, id, hash);
    await recoverExpired(client, id);
    const p = await detail(client, id, hash);
    if (
      action.action === "review-source" ||
      action.action === "repair-source"
    ) {
      const repairing = action.action === "repair-source";
      if (
        repairing
          ? p.sourceStatus !== "repairable"
          : !["uploaded", "repaired"].includes(p.sourceStatus)
      ) {
        conflict("当前基准图不允许此操作，请刷新查看状态。");
      }
      getOpenAI(repairing ? "修复" : "审核");
      await client.query(
        `UPDATE workflow_project SET previous_status=source_status,source_status=$2,
        source_error=NULL,requested_note=$3,review_locale=$4 WHERE id=$1`,
        [
          id,
          repairing ? "repairing" : "reviewing",
          repairing ? action.note || p.repairNote : null,
          locale,
        ],
      );
    } else {
      if (p.sourceStatus !== "ready") conflict("请先完成基准图审核。");
      if (action.action === "generate") {
        const selected = action.skillIds.map((key) =>
          catalog.find((s) => s.enabled && s.id === key),
        );
        if (selected.some((skill) => !skill))
          conflict("所选用途中有模板已停用，请刷新后重试。");
        if (p.outputs.some((o) => action.skillIds.includes(o.skill.id)))
          conflict("项目已包含所选用途，请重试单张或选择其他用途。");
        getOpenAI("生成商品图");
        for (const skill of selected)
          if (skill) {
            await client.query(
              "INSERT INTO workflow_output(project_id,skill_id,skill,review_locale) VALUES ($1,$2,$3,$4)",
              [id, skill.id, skill, locale],
            );
          }
      } else {
        const out = p.outputs.find((o) => o.skill.id === action.skillId);
        if (!out) throw new RequestError(404, "找不到这个项目中的成片。");
        if (action.action === "approve" || action.action === "reject") {
          if (out.version !== action.expectedVersion)
            conflict("成片或审核决定已更新，请刷新并核对最新版本。");
          if (out.status !== "reviewed" || !out.review)
            conflict("请先完成该成片的终审。");
          await client.query(
            `UPDATE workflow_output SET decision=$3,note=NULL,decided_at=now() WHERE project_id=$1 AND skill_id=$2`,
            [
              id,
              action.skillId,
              action.action === "approve" ? "approved" : "rejected",
            ],
          );
        } else {
          const regenerate = action.action === "retry-generation";
          if (
            regenerate
              ? !(
                  out.status === "generation-error" ||
                  (out.status === "reviewed" &&
                    (out.decision === "rejected" ||
                      (out.decision === "pending" &&
                        out.review?.verdict === "reject")))
                )
              : out.status !== "review-error"
          )
            conflict("当前成片不能执行这项重试，请刷新查看状态。");
          getOpenAI(regenerate ? "生成商品图" : "成片审核");
          await client.query(
            `UPDATE workflow_output SET status='queued',review_locale=$4,image=CASE WHEN $3 THEN NULL ELSE image END,
            review=NULL,decision='pending',note=NULL,decided_at=NULL,error=NULL,worker_token=NULL,lease_until=NULL
            WHERE project_id=$1 AND skill_id=$2`,
            [id, action.skillId, regenerate, locale],
          );
        }
      }
    }
    await touch(client, id);
    return detail(client, id, hash);
  });
}

export async function replaceSource(id: string, hash: string, image: Buffer) {
  return transaction(async (client) => {
    const p = await lockProject(client, id, hash);
    if (p.source_status !== "retake") conflict("只有待补拍项目可以替换原图。");
    await client.query(
      `UPDATE workflow_project SET source_image=$2,source_revision=source_revision+1,base_image=NULL,source_status='uploaded',source_review=NULL,
      source_error=NULL,repair_note=NULL,requested_note=NULL,previous_status=NULL,worker_token=NULL,lease_until=NULL,updated_at=now() WHERE id=$1`,
      [id, image],
    );
    return detail(client, id, hash);
  });
}
