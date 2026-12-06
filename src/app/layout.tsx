import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mewt · 喵遇 — 让你的猫猫先去替你相遇",
  description: "Mute the noise, let your cat meet first. 多源线下活动聚合 × Personal Agent 预社交路由器。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[#f7f8f9] text-[#131517] selection:bg-amber-200/70 selection:text-[#131517]">
        {children}
      </body>
    </html>
  );
}
