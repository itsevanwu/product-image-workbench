import type { NextRequest } from "next/server";
import { readForm, readImage } from "@/features/main-image/server/requests";
import { replaceSource } from "@/features/projects/server/actions";
import {
  json,
  projectError,
  requireOwner,
} from "@/features/projects/server/http";

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/projects/[id]/source">,
) {
  try {
    const { id } = await ctx.params;
    const hash = requireOwner(request, id);
    const image = await readImage(await readForm(request, 1), "image");
    return json({ project: await replaceSource(id, hash, image.bytes) });
  } catch (error) {
    return projectError(error);
  }
}
