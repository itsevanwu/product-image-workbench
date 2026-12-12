import { cookies, headers } from "next/headers";
import { Suspense } from "react";
import { localeCookie, resolveLocale } from "@/i18n/locale";
import { LocaleProvider } from "@/i18n/provider";
import { StudioShell } from "./workbench-navigation";
import "./globals.css";

async function LocalizedStudio({ children }: LayoutProps<"/">) {
  const [preferences, request] = await Promise.all([cookies(), headers()]);
  const locale = resolveLocale(
    request.get("accept-language"),
    preferences.get(localeCookie)?.value,
  );
  return (
    <LocaleProvider initial={locale}>
      <StudioShell>{children}</StudioShell>
    </LocaleProvider>
  );
}

export default function RootLayout(props: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="workbench antialiased">
        <Suspense fallback={null}>
          <LocalizedStudio {...props} />
        </Suspense>
      </body>
    </html>
  );
}
