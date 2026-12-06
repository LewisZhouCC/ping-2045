"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, CheckCircle2, Loader2, MapPin, Terminal } from "lucide-react";
import { CatAvatar } from "@/components/CatAvatar";
import type { WorldUserProfile } from "@/lib/world-types";

function HandoffDoneContent() {
  const searchParams = useSearchParams();
  const initialName = searchParams.get("nickname") || "你的猫猫";
  const rawReturnTo = searchParams.get("returnTo") || "/events/ship-it-sunday";
  const safeReturnTo = rawReturnTo.startsWith("/") ? rawReturnTo : "/";

  const [me, setMe] = useState<WorldUserProfile | null>(null);
  const [spotTrait, setSpotTrait] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/world/state", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.me) {
          setMe(data.me);
          if (data.me.catConfig?.spotTrait) {
            setSpotTrait(data.me.catConfig.spotTrait);
          }
        }
      })
      .catch(() => {});
  }, []);

  const displayName = me?.nickname || initialName;

  const handleSaveSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !spotTrait.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/world/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: me.id, spotTrait: spotTrait.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setMe(data.user);
        setSaved(true);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8f9] px-5 py-12 text-[#131517]">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-[0_1px_3px_rgba(19,21,23,0.04),0_20px_48px_-20px_rgba(19,21,23,0.14)] ring-1 ring-black/[0.06]">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-500/20">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>GitHub 授权成功</span>
        </div>

        <div className="mt-5 flex justify-center">
          <div className="rounded-3xl bg-[#f7f8f9] p-3">
            <CatAvatar
              seed={displayName}
              traits={me?.fingerprint.tags.join(" ") || "agent 眼镜"}
              override={me?.catConfig}
              size={76}
              walking
            />
          </div>
        </div>

        <h1 className="mt-4 text-xl font-semibold tracking-tight text-[#131517]">
          猫猫「{displayName}」已交回给你的 Agent
        </h1>

        <div className="mt-4 rounded-2xl bg-[#f7f8f9] p-4 text-left text-sm leading-relaxed text-[#5f6368]">
          <div className="flex items-center gap-1.5 font-semibold text-[#131517]">
            <Terminal className="h-4 w-4 text-emerald-700" />
            <span>请关闭此标签页，切回你的 Agent 继续</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5f6368]">
            你的 WorkBuddy / Cursor / Claude Code 会自动感知授权结果（或直接切回去回复一声「好了」），并继续派猫入场物色同频伙伴。
          </p>
        </div>

        {me && (
          <form onSubmit={handleSaveSpot} className="mt-5 text-left">
            <label className="flex items-center gap-1 text-xs font-medium text-[#5f6368]">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              <span>顺手登记你的现场位置 / 穿搭特征（选填，同步给 Agent）</span>
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={spotTrait}
                onChange={(e) => {
                  setSpotTrait(e.target.value);
                  setSaved(false);
                }}
                placeholder="如：右排第二桌 · 穿黑卫衣戴眼镜"
                className="min-w-0 flex-1 rounded-xl bg-[#f7f8f9] px-3.5 py-2 text-xs text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
              />
              <button
                type="submit"
                disabled={saving || !spotTrait.trim()}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#131517] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2a2e33] disabled:opacity-40"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : saved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>已同步</span>
                  </>
                ) : (
                  <span>保存</span>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 border-t border-black/[0.06] pt-4">
          <Link
            href={safeReturnTo}
            className="inline-flex items-center gap-1 text-xs text-[#8c9196] transition-colors hover:text-[#131517]"
          >
            <span>或者留在这里直接围观现场房间</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function HandoffDonePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8f9]">
          <Loader2 className="h-5 w-5 animate-spin text-[#5f6368]" />
        </div>
      }
    >
      <HandoffDoneContent />
    </Suspense>
  );
}
