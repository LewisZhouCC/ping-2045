"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CatAvatar } from "@/components/CatAvatar";
import type { MewtSession } from "@/lib/use-mewt-session";

interface SiteHeaderProps {
  session: MewtSession | null;
  onOpenMyProfile: () => void;
}

export function SiteHeader({ session, onOpenMyProfile }: SiteHeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isStage = pathname.startsWith("/stage");

  return (
    <header className="relative mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
      {/* Unified Brand Wordmark */}
      <Link href="/" className="flex items-center gap-2 text-[#131517]">
        <CatAvatar
          seed={session?.nickname || "Mewt"}
          traits={session?.tags.join(" ") || "agent 眼镜"}
          override={session?.catOverride}
          size={30}
        />
        <span className="text-lg font-semibold tracking-tight">Mewt</span>
        <span className="text-sm text-[#8c9196]">喵遇</span>
      </Link>

      {/* Unified Center Navigation (Identical across all pages) */}
      <nav className="flex items-center gap-6 text-sm">
        <Link
          href="/"
          className={`transition-colors duration-150 ${
            isHome ? "font-semibold text-[#131517]" : "text-[#5f6368] hover:text-[#131517]"
          }`}
        >
          本周相遇
        </Link>
        <Link
          href="/stage"
          className={`transition-colors duration-150 ${
            isStage ? "font-semibold text-[#131517]" : "text-[#5f6368] hover:text-[#131517]"
          }`}
        >
          猫猫游乐场
        </Link>
        <Link
          href="/skill.md"
          target="_blank"
          className="text-[#5f6368] transition-colors duration-150 hover:text-[#131517]"
        >
          Agent 协议
        </Link>
      </nav>

      {/* Unified Right Multi-Tenant Account Pill */}
      <button
        type="button"
        onClick={onOpenMyProfile}
        className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-[#131517] shadow-xs ring-1 ring-black/[0.08] transition-colors duration-150 hover:bg-black/[0.03]"
      >
        {session ? (
          <>
            <CatAvatar
              seed={session.nickname}
              traits={session.tags.join(" ")}
              override={session.catOverride}
              size={22}
            />
            <span className="max-w-[96px] truncate">{session.nickname}</span>
          </>
        ) : (
          <span>领养我的猫猫</span>
        )}
      </button>
    </header>
  );
}
