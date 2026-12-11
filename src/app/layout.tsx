import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { HeaderLinks, WorkbenchNavigation } from "./workbench-navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "物影工作室 · 商品图创作空间",
    template: "%s · 物影工作室",
  },
  description:
    "从原图审核、按用途生成，到人工选片和交付，在同一个项目中完成商品图制作。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="workbench antialiased">
        <a className="skip-link" href="#studio-content">
          跳到页面内容
        </a>
        <header className="workbench-header">
          <div className="workbench-width studio-nav">
            <Suspense fallback={<HeaderLinks />}>
              <WorkbenchNavigation />
            </Suspense>
            <span className="studio-signature">
              <i aria-hidden="true" />
              商品影像工坊
            </span>
          </div>
        </header>
        <div id="studio-content" tabIndex={-1}>
          {children}
        </div>
        <footer className="studio-footer workbench-width">
          <span>
            物影工作室 <b> / </b> STILLROOM STUDIO
          </span>
          <nav aria-label="单项工具">
            <Link href="/review">单图预审</Link>
            <Link href="/skills">制作指南</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
