import { reviewLocale } from "@/i18n/locale";
import type { NextRequest } from "next/server";
import { applyAction } from "@/features/projects/server/actions";
import { dispatch } from "@/features/projects/server/dispatch";
import {
  json,
  projectError,
  readAction,
  requireOwner,
} from "@/features/projects/server/http";

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/projects/[id]/actions">,
) {
  try {
    const { id } = await ctx.params;
    const hash = requireOwner(request, id);
    const action = await readAction(request);
    const project = await applyAction(id, hash, action, reviewLocale(request));
    dispatch(project);
    return json(
      { project },
      action.action === "approve" || action.action === "reject" ? 200 : 202,
    );
  } catch (error) {
    return projectError(error);
  }
}
