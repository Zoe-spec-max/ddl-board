import type { Metadata, Viewport } from "next";
import GlassLight from "@/components/GlassLight";
import { THEME_INIT_SCRIPT } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "DDL 看板",
  description: "班级作业和考试截止日期，一眼看出最近要交什么",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef0f7" },
    { media: "(prefers-color-scheme: dark)", color: "#07070d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // dark 类由下面的脚本在页面画出来之前加上，所以服务端和浏览器的 class 可能不同，属正常
    <html lang="zh-CN" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* 背景光斑，玻璃卡片会透出它们的颜色 */}
        <div className="bg-blobs" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <GlassLight />
        {children}
      </body>
    </html>
  );
}
