import { z } from "zod";
import type { NextRequest } from "next/server";
import {
  readForm,
  readImage,
  RequestError,
} from "@/features/main-image/server/requests";
import { json, owner, projectError } from "@/features/projects/server/http";
import { createProject, listProjects } from "@/features/projects/server/read";

const cursorShape = z.object({ updatedAt: z.iso.datetime(), id: z.uuid() });
function parseCursor(input: string | null) {
  if (!input) return undefined;
  try {
    if (input.length > 256) throw Error();
    return cursorShape.parse(
      JSON.parse(Buffer.from(input, "base64url").toString("utf8")),
    );
  } catch {
    throw new RequestError(400, "档案分页信息无效，请重新载入。");
  }
}

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams;
    const search = (query.get("q") ?? "").trim();
    if (search.length > 100)
      throw new RequestError(400, "项目名称最多支持 100 个字符。");
    const cursor = parseCursor(query.get("cursor"));
    const browser = owner(request, true);
    const page = browser.hash
      ? await listProjects(browser.hash, search, cursor)
      : { projects: [], nextCursor: null };
    return browser.issue(json(page));
  } catch (error) {
    return projectError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const form = await readForm(request, 1);
    const names = form.getAll("name"),
      name = names[0];
    if (
      names.length !== 1 ||
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    )
      throw new RequestError(422, "项目名称须为 1 至 100 个字符。");
    const { bytes } = await readImage(form, "image");
    const browser = owner(request, true);
    if (!browser.hash) throw new RequestError(500, "无法创建浏览器凭据。");
    const project = await createProject(browser.hash, name.trim(), bytes);
    return browser.issue(json({ project }, 201));
  } catch (error) {
    return projectError(error);
  }
}
