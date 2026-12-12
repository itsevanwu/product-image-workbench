import { NextResponse } from "next/server";
import { localeCookie, localeMaxAge, studioPath } from "@/i18n/locale";

// Links from the portfolio and README set the language once, then return to
// the regular studio URL so changing language later survives a refresh.
export async function GET(
  _request: Request,
  context: RouteContext<"/open/[locale]">,
) {
  const { locale } = await context.params;
  if (locale !== "en" && locale !== "zh") {
    return new Response(null, { status: 404 });
  }
  const response = new NextResponse(null, {
    status: 307,
    headers: { Location: studioPath, "Cache-Control": "private, no-store" },
  });
  response.cookies.set(localeCookie, locale === "en" ? "en" : "zh-CN", {
    path: studioPath,
    maxAge: localeMaxAge,
    sameSite: "lax",
  });
  return response;
}
