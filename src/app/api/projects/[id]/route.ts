import type { NextRequest } from "next/server";
import { dispatch } from "@/features/projects/server/dispatch";
import {
  json,
  projectError,
  requireOwner,
} from "@/features/projects/server/http";
import { getProject } from "@/features/projects/server/read";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/projects/[id]">,
) {
  try {
    const { id } = await ctx.params;
    const project = await getProject(id, requireOwner(request, id));
    dispatch(project);
    return json({ project });
  } catch (error) {
    return projectError(error);
  }
}
