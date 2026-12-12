"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { StudioIcon } from "@/components/studio/icon";
import { useStudio } from "@/i18n/provider";

export function StudioShell({ children }: { children: ReactNode }) {
  const { locale, setLocale, t } = useStudio();
  const pathname = usePathname();
  const [archive, setArchive] = useState(false);
  useEffect(() => {
    function readHash() {
      setArchive(pathname === "/" && window.location.hash === "#projects");
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    window.addEventListener("popstate", readHash);
    return () => {
      window.removeEventListener("hashchange", readHash);
      window.removeEventListener("popstate", readHash);
    };
  }, [pathname]);

  const active =
    (pathname === "/" && archive) || pathname.startsWith("/projects/")
      ? "/#projects"
      : pathname;
  const links = [
    { href: "/", label: t.nav.studio },
    { href: "/#projects", label: t.nav.projects },
    { href: "/skills", label: t.nav.guide },
  ];
  const title =
    pathname === "/skills"
      ? t.nav.guide
      : pathname === "/review"
        ? t.nav.review
        : pathname.startsWith("/projects/")
          ? t.project.title
          : t.nav.title;

  return (
    <>
      <title>{`${title} · ${t.nav.brand}`}</title>
      <meta name="description" content={t.nav.description} />
      <a className="skip-link" href="#studio-content">
        {t.nav.skip}
      </a>
      <header className="workbench-header">
        <div className="workbench-width studio-nav">
          <Link
            href="/"
            aria-label={t.nav.home}
            className="workbench-brand"
            onNavigate={() => setArchive(false)}
          >
            <span className="workbench-mark">
              <StudioIcon name="aperture" width="24" height="24" />
            </span>
            <span>{t.nav.brand}</span>
          </Link>
          <nav aria-label={t.nav.navigation} className="workbench-tabs">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === active ? "location" : undefined}
                className="workbench-tab"
                onNavigate={() => setArchive(href === "/#projects")}
              >
                {label}
              </Link>
            ))}
          </nav>
          <fieldset className="studio-language" aria-label={t.nav.language}>
            {(["zh-CN", "en"] as const).map((code) => (
              <button
                type="button"
                lang={code}
                key={code}
                aria-pressed={locale === code}
                onClick={() => setLocale(code)}
              >
                {code === "en" ? "English" : "中文"}
              </button>
            ))}
          </fieldset>
        </div>
      </header>
      <div id="studio-content" tabIndex={-1}>
        {children}
      </div>
      <footer className="studio-footer workbench-width">
        <span>{t.nav.brand}</span>
        <nav aria-label={t.nav.tools}>
          <Link href="/review">{t.nav.review}</Link>
          <Link href="/skills">{t.nav.guide}</Link>
        </nav>
      </footer>
    </>
  );
}
