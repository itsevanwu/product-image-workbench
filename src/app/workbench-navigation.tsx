"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const features = [
  { href: "/", label: "主图审核" },
  { href: "/product-images", label: "商品套图" },
  { href: "/skills", label: "Skill 管理" },
] as const;

export function WorkbenchNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="工作台功能" className="workbench-tabs">
      {features.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="workbench-tab"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
