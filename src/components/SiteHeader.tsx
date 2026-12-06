"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CatAvatar } from "@/components/CatAvatar";
import type { WorldUserProfile } from "@/lib/world-types";

interface SiteHeaderProps {
  me: WorldUserProfile | null;
  onOpenMyProfile: () => void;
}

export function SiteHeader({ me, onOpenMyProfile }: SiteHeaderProps) {
  const pathname = usePathname();
  const isMap = pathname === "/";

  return (
    <header className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
      <Link href="/" className="flex items-center gap-2 text-[#131517]">
        <CatAvatar
          seed={me?.nickname || "Mewt"}
          traits={me?.fingerprint.tags.join(" ") || "agent 眼镜"}
          override={me?.catConfig}
          size={30}
        />
        <span className="text-lg font-semibold tracking-tight">Mewt</span>
        <span className="text-sm text-[#8c9196]">喵遇</span>
      </Link>

      <div className="flex items-center gap-6 text-sm">
        <Link
          href="/"
          className={`transition-colors duration-150 ${
            isMap ? "font-semibold text-[#131517]" : "text-[#5f6368] hover:text-[#131517]"
          }`}
        >
          街区地图
        </Link>
        <Link
          href="/skill.md"
          target="_blank"
          className="text-[#5f6368] transition-colors duration-150 hover:text-[#131517]"
        >
          Agent 协议
        </Link>

        <button
          type="button"
          onClick={onOpenMyProfile}
          className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-[#131517] shadow-xs ring-1 ring-black/[0.08] transition-colors duration-150 hover:bg-black/[0.03]"
        >
          {me ? (
            <>
              <CatAvatar
                seed={me.nickname}
                traits={me.fingerprint.tags.join(" ")}
                override={me.catConfig}
                size={22}
              />
              <span className="max-w-[104px] truncate">{me.nickname}</span>
            </>
          ) : (
            <span>领养我的猫猫</span>
          )}
        </button>
      </div>
    </header>
  );
}
