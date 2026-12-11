import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "商品图工作台",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
