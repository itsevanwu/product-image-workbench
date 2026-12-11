import type { Metadata } from "next";
import { WorkbenchNavigation } from "./workbench-navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "商品图工作台",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="workbench antialiased">
        <header className="workbench-header">
          <div className="workbench-width">
            <div className="workbench-brand">
              <span className="workbench-mark" aria-hidden="true">
                <span />
              </span>
              商品图工作台
            </div>
            <WorkbenchNavigation />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
