import type { Locale } from "@/i18n/locale";
import { skillText } from "@/i18n/skills";
import type { PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { RequestError } from "@/features/main-image/server/requests";
import type {
  ProjectDetail,
  ProjectOutput,
  ProjectStage,
  ProjectSummary,
  SourceStatus,
} from "../contracts";
import { db, transaction } from "./db";
import { missingProject } from "./http";

type ProjectRow = {
  id: string;
  name: string;
  source_status: SourceStatus;
  source_revision: number;
  created_at: Date;
  updated_at: Date;
  output_count: number;
  approved_count: number;
  active_count: number;
  has_base: boolean;
  source_review: ProjectDetail["sourceReview"];
  repair_note: string | null;
  source_error: string | null;
};
type OutputRow = {
  version: number;
  skill: ProjectOutput["skill"];
  status: ProjectOutput["status"];
  has_image: boolean;
  review: ProjectOutput["review"];
  decision: ProjectOutput["decision"];
  error: string | null;
  note: string | null;
  decided_at: Date | null;
};
const projectFields = `p.id,p.name,p.source_status,p.source_revision,p.created_at,p.updated_at,
  n.output_count,n.approved_count,n.active_count`;
const projectFrom = `FROM workflow_project p CROSS JOIN LATERAL (
  SELECT count(*)::int AS output_count, count(*) FILTER (WHERE decision='approved')::int AS approved_count,
  count(*) FILTER (WHERE status IN ('queued','generating','reviewing'))::int AS active_count
  FROM workflow_output WHERE project_id=p.id) n`;
const path = (id: string, asset: string) =>
  `${process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH || ""}/api/projects/${id}/assets/${encodeURIComponent(asset)}`;
function summarize(p: ProjectRow): ProjectSummary {
  const stage: ProjectStage =
    p.source_status !== "ready"
      ? "source"
      : !p.output_count || p.active_count
        ? "production"
        : p.output_count === p.approved_count
          ? "delivered"
          : "review";
  return {
    id: p.id,
    name: p.name,
    createdAt: p.created_at.toISOString(),
    updatedAt: p.updated_at.toISOString(),
    sourceStatus: p.source_status,
    stage,
    sourceUrl: `${path(p.id, "source")}?v=${p.source_revision}`,
    outputCount: p.output_count,
    approvedCount: p.approved_count,
  };
}

type ArchiveCursor = { updatedAt: string; id: string };
export async function listProjects(
  hash: string,
  search: string,
  cursor?: ArchiveCursor,
) {
  const pageSize = 12;
  const { rows } = await db().query<ProjectRow>(
    `SELECT ${projectFields} ${projectFrom}
    WHERE p.owner_hash=$1 AND strpos(lower(p.name),lower($2)) > 0
    AND ($3::timestamptz IS NULL OR p.updated_at<$3 OR (p.updated_at=$3 AND p.id>$4::uuid))
    ORDER BY p.updated_at DESC,p.id LIMIT $5`,
    [hash, search, cursor?.updatedAt ?? null, cursor?.id ?? null, pageSize + 1],
  );
  const projects = rows.slice(0, pageSize).map(summarize);
  const last = projects.at(-1);
  const nextCursor =
    rows.length > pageSize && last
      ? Buffer.from(
          JSON.stringify({ updatedAt: last.updatedAt, id: last.id }),
        ).toString("base64url")
      : null;
  return { projects, nextCursor };
}
export async function createProject(hash: string, name: string, bytes: Buffer) {
  const id = randomUUID();
  const result = await transaction(async (client) => {
    await client.query(
      `INSERT INTO workflow_project(id,owner_hash,name,source_image) VALUES ($1,$2,$3,$4)`,
      [id, hash, name, bytes],
    );
    return detail(client, id, hash);
  });
  return result;
}

export async function detail(
  client: PoolClient,
  id: string,
  hash: string,
): Promise<ProjectDetail> {
  const {
    rows: [p],
  } = await client.query<ProjectRow>(
    `SELECT ${projectFields},p.base_image IS NOT NULL AS has_base,
    p.source_review,p.repair_note,p.source_error ${projectFrom} WHERE p.id=$1 AND p.owner_hash=$2`,
    [id, hash],
  );
  if (!p) throw missingProject();
  const { rows } = await client.query<OutputRow>(
    `SELECT skill - 'markdown' - 'revision' - 'enabled' - 'version' AS skill,
    version,status,image IS NOT NULL AS has_image,review,decision,error,note,decided_at
    FROM workflow_output WHERE project_id=$1 ORDER BY created_at,skill_id`,
    [id],
  );
  return {
    ...summarize(p),
    sourceReview: p.source_review,
    sourceError: p.source_error,
    repairNote: p.repair_note,
    baseUrl: p.has_base
      ? `${path(id, "base")}?v=${p.source_revision}`
      : p.source_status === "ready"
        ? `${path(id, "source")}?v=${p.source_revision}`
        : null,
    outputs: rows.map((r) => {
      const url = `${path(id, r.skill.id)}?v=${r.version}`;
      return {
        version: r.version,
        skill: r.skill,
        status: r.status,
        imageUrl: r.has_image ? url : null,
        downloadUrl: r.decision === "approved" ? `${url}&download=1` : null,
        review: r.review,
        error: r.error,
        decision: r.decision,
        note: r.note,
        decidedAt: r.decided_at?.toISOString() ?? null,
      };
    }),
  };
}

export async function lockProject(
  client: PoolClient,
  id: string,
  hash?: string,
) {
  const {
    rows: [p],
  } = await client.query<{
    source_status: SourceStatus;
    previous_status: SourceStatus | null;
  }>(
    `SELECT source_status,previous_status FROM workflow_project WHERE id=$1 AND ($2::text IS NULL OR owner_hash=$2) FOR UPDATE`,
    [id, hash ?? null],
  );
  if (!p) throw missingProject();
  return p;
}

// A process can stop during a paid request. Offer an explicit retry when its lease
// expires. Never automatically repeat a request that could already have been billed.
export async function recoverExpired(client: PoolClient, id: string) {
  const source = await client.query(
    `UPDATE workflow_project SET source_status=previous_status,previous_status=NULL,requested_note=NULL,
    worker_token=NULL,lease_until=NULL,source_error='处理已中断，可重新提交这一步。',updated_at=now()
    WHERE id=$1 AND lease_until < now()`,
    [id],
  );
  const outputs = await client.query(
    `UPDATE workflow_output SET status=CASE WHEN image IS NULL THEN 'generation-error' ELSE 'review-error' END,
    worker_token=NULL,lease_until=NULL,error='处理已中断，可重试这张图片。' WHERE project_id=$1 AND lease_until < now()`,
    [id],
  );
  if (!source.rowCount && outputs.rowCount) await touch(client, id);
}
export function touch(client: PoolClient, id: string) {
  return client.query(
    "UPDATE workflow_project SET updated_at=now() WHERE id=$1",
    [id],
  );
}
export async function getProject(id: string, hash: string) {
  return transaction(async (client) => {
    await lockProject(client, id, hash);
    await recoverExpired(client, id);
    return detail(client, id, hash);
  });
}

export async function getAsset(
  id: string,
  hash: string,
  key: string,
  download: boolean,
  requestedVersion: string | null,
  locale: Locale,
) {
  if (download && (key === "source" || key === "base"))
    throw new RequestError(409, "仅可交付已人工批准的成片。");
  const query =
    key === "source" || key === "base"
      ? `SELECT ${key === "source" ? "source_image" : "base_image"} AS image,source_revision AS version,NULL::text AS label,'pending' AS decision FROM workflow_project WHERE id=$1 AND owner_hash=$2`
      : `SELECT o.image,o.version,o.skill->>'label' AS label,o.decision FROM workflow_output o JOIN workflow_project p ON p.id=o.project_id
     WHERE p.id=$1 AND p.owner_hash=$2 AND o.skill_id=$3`;
  const {
    rows: [asset],
  } = await db().query<{
    image: Buffer | null;
    version: number;
    label: string | null;
    decision: string;
  }>(query, key === "source" || key === "base" ? [id, hash] : [id, hash, key]);
  if (!asset?.image) throw new RequestError(404, "找不到这张图片。");
  if (download && asset.decision !== "approved")
    throw new RequestError(409, "请先审核并人工批准这张成片。");
  if (requestedVersion !== null && requestedVersion !== String(asset.version))
    throw new RequestError(409, "这张图片已更新，请重新打开项目。");
  const { label } = skillText(
    { id: key, label: asset.label || "product" },
    locale,
  );
  const name = label.replace(/[^\p{L}\p{N}\- _]/gu, "_");
  return new Response(new Uint8Array(asset.image), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": download
        ? `attachment; filename="product.webp"; filename*=UTF-8''${encodeURIComponent(name)}.webp`
        : "inline",
    },
  });
}
