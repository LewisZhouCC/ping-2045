import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ping! 20:45 — 把今晚散场后的 15 分钟托管给你的 Agent",
  description: "Ship it Sunday 漕河泾压轴场 · 被动赴约生成器",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-[#0a0c10] text-slate-100 selection:bg-amber-500/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
