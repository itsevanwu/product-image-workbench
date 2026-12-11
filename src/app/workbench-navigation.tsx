"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { StudioIcon } from "@/components/studio/icon";

const links = [
  { href: "/", label: "创作空间" },
  { href: "/#projects", label: "项目档案" },
  { href: "/skills", label: "制作指南" },
] as const;

export function HeaderLinks({
  active,
  navigate,
}: {
  active?: string;
  navigate?: (archive: boolean) => void;
}) {
  return (
    <>
      <Link
        href="/"
        aria-label="物影工作室首页"
        className="workbench-brand"
        onNavigate={() => navigate?.(false)}
      >
        <span className="workbench-mark">
          <StudioIcon name="aperture" width="24" height="24" />
        </span>
        <span>
          物影工作室<small>STILLROOM STUDIO</small>
        </span>
      </Link>
      <nav aria-label="工作室导航" className="workbench-tabs">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === active ? "location" : undefined}
            className="workbench-tab"
            onNavigate={() => navigate?.(href === "/#projects")}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function WorkbenchNavigation() {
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
  return <HeaderLinks active={active} navigate={setArchive} />;
}
