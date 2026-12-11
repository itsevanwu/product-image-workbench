import { createHash, randomBytes } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RequestError } from "@/features/main-image/server/requests";
import { maxRepairNoteLength } from "@/features/main-image/contracts";

const cookieName = "workbench_owner";
const cookiePath = process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH || "/";
const sensitive = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
};

export function owner(request: NextRequest, create = false) {
  const existing = request.cookies.get(cookieName)?.value;
  const valid = existing && /^[a-f0-9]{64}$/.test(existing);
  const token = valid
    ? existing
    : create
      ? randomBytes(32).toString("hex")
      : null;
  return {
    hash: token ? createHash("sha256").update(token).digest("hex") : null,
    issue(response: NextResponse) {
      if (!valid && token)
        response.cookies.set(cookieName, token, {
          httpOnly: true,
          path: cookiePath,
          sameSite: "strict",
          secure:
            request.nextUrl.protocol === "https:" ||
            request.headers.get("x-forwarded-proto") === "https",
          maxAge: 60 * 60 * 24 * 365,
        });
      return response;
    },
  };
}

export function requireOwner(request: NextRequest, id: string) {
  const hash = owner(request).hash;
  if (!hash || !z.uuid().safeParse(id).success) throw missingProject();
  return hash;
}
export function missingProject() {
  return new RequestError(404, "找不到这个项目。");
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: sensitive });
}
export function projectError(error: unknown) {
  if (error instanceof RequestError)
    return json({ error: error.message }, error.status);
  console.error("Workflow request failed", {
    code: (error as NodeJS.ErrnoException)?.code,
    kind: error instanceof Error ? error.name : "unknown",
  });
  return json(
    { error: "暂时无法访问项目数据库，请检查连接和迁移后重试。" },
    503,
  );
}
export function verifyOrigin(request: Request) {
  if (
    ["cross-site", "same-site"].includes(
      request.headers.get("sec-fetch-site") ?? "",
    )
  ) {
    throw new RequestError(403, "请在工作台页面操作。");
  }
}
const skillId = z.string().min(1).max(100);
const note = z.string().trim().max(maxRepairNoteLength).optional();
const actions = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review-source") }),
  z.object({ action: z.literal("repair-source"), note }),
  z.object({
    action: z.literal("generate"),
    skillIds: z
      .array(skillId)
      .min(1)
      .max(12)
      .refine((ids) => new Set(ids).size === ids.length),
  }),
  z.object({ action: z.literal("retry-generation"), skillId }),
  z.object({ action: z.literal("retry-review"), skillId }),
  z.object({
    action: z.literal("approve"),
    skillId,
    expectedVersion: z.number().int().positive(),
    note,
  }),
  z.object({
    action: z.literal("reject"),
    skillId,
    expectedVersion: z.number().int().positive(),
    note,
  }),
]);
export async function readAction(request: Request) {
  verifyOrigin(request);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new RequestError(415, "请使用 JSON 提交操作。");
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, "缺少项目操作。");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16 * 1024) {
        await reader.cancel();
        throw new RequestError(413, "项目操作内容过长。");
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  let input: unknown;
  try {
    input = JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    throw new RequestError(400, "项目操作格式有误。");
  }
  const result = actions.safeParse(input);
  if (!result.success)
    throw new RequestError(422, "请选择有效的操作、用途和说明。");
  return result.data;
}
