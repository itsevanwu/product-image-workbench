import { connection } from "next/server";
import { z } from "zod";
import {
  generationSkillFields,
  listGenerationSkills,
  saveGenerationSkill,
} from "@/features/product-images/server/skills";
import { SkillStoreError } from "@/features/skills/server/storage";
import { listSkills, updateSkill } from "@/features/skills/server/store";

const skillUpdate = z.object({
  id: z.string(),
  revision: z.string(),
  markdown: z.string(),
});
const generationSkillUpdate = generationSkillFields.extend({
  id: z.string(),
  revision: z.string(),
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
    const [skills, generationSkills] = await Promise.all([
      listSkills(),
      listGenerationSkills(),
    ]);
    return Response.json(
      {
        skills,
        generationSkills,
        editable: process.env.NODE_ENV === "development",
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return skillError(error, "暂时无法载入 Skill。");
  }
}

function skillWriteError(request: Request) {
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
}

export async function POST(request: Request) {
  const error = skillWriteError(request);
  if (error) return error;

  const body = generationSkillFields.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return Response.json(
      { error: "请填写有效的名称、用途、画幅和 Markdown。" },
      { status: 422 },
    );
  }
  try {
    return Response.json(
      { skill: await saveGenerationSkill(body.data) },
      { status: 201 },
    );
  } catch (error) {
    return skillError(error, "暂时无法新增 Skill，草稿可保留后重试。");
  }
}

export async function PUT(request: Request) {
  const error = skillWriteError(request);
  if (error) return error;

  const submission: unknown = await request.json().catch(() => null);
  const body = skillUpdate.safeParse(submission);
  if (!body.success) {
    return Response.json(
      { error: "无法读取 Skill 编辑内容。" },
      { status: 400 },
    );
  }
  try {
    const { id, revision, markdown } = body.data;
    if (id.startsWith("product-image-")) {
      const generation = generationSkillUpdate.safeParse(submission);
      if (!generation.success) {
        return Response.json(
          { error: "请填写有效的名称、用途、画幅和 Markdown。" },
          { status: 422 },
        );
      }
      const { id, revision, ...fields } = generation.data;
      return Response.json({
        skill: await saveGenerationSkill(fields, { id, revision }),
      });
    }
    const skill = await updateSkill(id, revision, markdown);
    return Response.json({ skill });
  } catch (error) {
    return skillError(error, "暂时无法保存 Skill，草稿可保留后重试。");
  }
}
