import { connection } from "next/server";
import { z } from "zod";
import {
  listSkills,
  SkillStoreError,
  updateSkill,
} from "@/features/skills/server/store";

const skillUpdate = z.object({
  id: z.string(),
  revision: z.string(),
  markdown: z.string(),
});

function skillError(error: unknown, fallback: string) {
  if (error instanceof SkillStoreError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(
    "Skill storage request failed",
    error instanceof Error ? error.name : "Unknown",
  );
  return Response.json({ error: fallback }, { status: 500 });
}

export async function GET() {
  await connection();
  try {
    return Response.json(
      {
        skills: await listSkills(),
        editable: process.env.NODE_ENV === "development",
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return skillError(error, "暂时无法载入 Skill。");
  }
}

export async function PUT(request: Request) {
  if (
    process.env.NODE_ENV !== "development" ||
    ["cross-site", "same-site"].includes(
      request.headers.get("sec-fetch-site") ?? "",
    )
  ) {
    return Response.json(
      { error: "请在本地 dev 工作台编辑 Skill。" },
      { status: 403 },
    );
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { error: "无法读取 Skill 编辑内容。" },
      { status: 415 },
    );
  }
  if (Number(request.headers.get("content-length")) > 512 * 1024) {
    return Response.json({ error: "Skill 内容过长。" }, { status: 413 });
  }

  const body = skillUpdate.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      { error: "无法读取 Skill 编辑内容。" },
      { status: 400 },
    );
  }
  try {
    const { id, revision, markdown } = body.data;
    const skill = await updateSkill(id, revision, markdown);
    return Response.json({ skill });
  } catch (error) {
    return skillError(error, "暂时无法保存 Skill，草稿可保留后重试。");
  }
}
