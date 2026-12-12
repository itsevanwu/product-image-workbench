import { localeCookie, resolveLocale } from "@/i18n/locale";
import { createHash, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

// The studio is private in production. A second, per-browser credential scopes project records.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/api/health") return NextResponse.next();
  const english =
    resolveLocale(
      request.headers.get("accept-language"),
      request.cookies.get(localeCookie)?.value,
    ) === "en";
  const name = process.env.WORKBENCH_USER;
  const password = process.env.WORKBENCH_PASSWORD;
  if (!name || !password) {
    if (process.env.NODE_ENV !== "production" && !name && !password)
      return NextResponse.next();
    return new Response(
      english
        ? "Studio access is not configured. Contact your administrator."
        : "工作室访问凭据尚未配置，请联系部署人员。",
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
  const expected = `Basic ${Buffer.from(`${name}:${password}`).toString("base64")}`;
  const header = request.headers.get("authorization") ?? "";
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(hash(header), hash(expected)))
    return new Response(
      english
        ? "Sign in with your team’s studio credentials."
        : "请使用团队工作室凭据登录。",
      {
        status: 401,
        headers: {
          "WWW-Authenticate":
            'Basic realm="Product image studio", charset="UTF-8"',
          "Cache-Control": "no-store",
        },
      },
    );
  return NextResponse.next();
}

export const config = { matcher: "/:path*" };
