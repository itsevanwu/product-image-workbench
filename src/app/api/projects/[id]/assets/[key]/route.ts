import { resolveLocale, localeCookie } from "@/i18n/locale";
import type { NextRequest } from "next/server";
import { projectError, requireOwner } from "@/features/projects/server/http";
import { getAsset } from "@/features/projects/server/read";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/projects/[id]/assets/[key]">,
) {
  try {
    const { id, key } = await ctx.params;
    return await getAsset(
      id,
      requireOwner(request, id),
      key,
      request.nextUrl.searchParams.get("download") === "1",
      request.nextUrl.searchParams.get("v"),
      resolveLocale(
        request.headers.get("accept-language"),
        request.cookies.get(localeCookie)?.value,
      ),
    );
  } catch (error) {
    return projectError(error);
  }
}
