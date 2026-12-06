import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ping! 2045 · Encounter Hub",
  description: "把找活动与破冰交给 Personal Agent，让你的猫猫替你去线下相遇。",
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
