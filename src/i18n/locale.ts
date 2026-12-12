export type Locale = "zh-CN" | "en";
export const localeCookie = "workbench_locale";
export const studioPath = process.env.NEXT_PUBLIC_WORKBENCH_BASE_PATH || "/";
export const localeMaxAge = 60 * 60 * 24 * 365;

export function resolveLocale(
  acceptLanguage: string | null,
  saved?: string,
): Locale {
  if (saved === "zh-CN" || saved === "en") return saved;

  let best: Locale = "zh-CN";
  let priority = 0;
  for (const entry of acceptLanguage?.split(",") ?? []) {
    const [tag, weight] = entry
      .trim()
      .toLowerCase()
      .split(/;\s*q=/);
    const language = tag.split("-")[0];
    const q = weight === undefined ? 1 : Number(weight);
    if ((language === "zh" || language === "en") && q > priority && q <= 1) {
      best = language === "en" ? "en" : "zh-CN";
      priority = q;
    }
  }
  return best;
}

export function reviewLocale(request: Request): Locale {
  return resolveLocale(request.headers.get("accept-language"));
}

export function feedbackLanguage(locale: Locale) {
  return locale === "en" ? "英语" : "简体中文";
}
