"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import { en } from "./en";
import { type Locale, localeCookie, localeMaxAge, studioPath } from "./locale";
import { zh } from "./zh";

const StudioLocale = createContext<{
  locale: Locale;
  setLocale: (next: Locale) => void;
} | null>(null);

export function LocaleProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initial);
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function changeLocale(next: Locale) {
    // biome-ignore lint/suspicious/noDocumentCookie: persist the fixed locale before the next navigation, including on browsers without Cookie Store.
    document.cookie = `${localeCookie}=${next}; Path=${studioPath}; Max-Age=${localeMaxAge}; SameSite=Lax`;
    setLocale(next);
  }

  return (
    <StudioLocale.Provider value={{ locale, setLocale: changeLocale }}>
      <div lang={locale}>{children}</div>
    </StudioLocale.Provider>
  );
}

export function useStudio() {
  const context = useContext(StudioLocale);
  if (!context) throw new Error("Missing LocaleProvider");
  return { ...context, t: context.locale === "en" ? en : zh };
}
