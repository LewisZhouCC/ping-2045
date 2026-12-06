"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  Copy,
  Loader2,
  MapPin,
  RotateCcw,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type { EventSource, WorldEventView, WorldUserProfile } from "@/lib/world-types";
import { useMewtUserId } from "@/lib/use-mewt-session";
import { SiteHeader, GitHubMark } from "@/components/SiteHeader";
import { AgentPlayground } from "@/components/AgentPlayground";
import { CatAvatar } from "@/components/CatAvatar";
import { CatProfileDrawer } from "@/components/CatProfileDrawer";
import { downloadHubEventIcs } from "@/lib/ics";

const SOURCE_LABEL: Record<EventSource, string> = {
  luma: "Luma",
  quyundong: "趣运动",
  host_direct: "主办方直连",
  community_crawl: "社区聚合",
};

export default function NeighborhoodMapPage() {
  const router = useRouter();
  const { userId, hydrated, setUserId } = useMewtUserId();

  const [events, setEvents] = useState<WorldEventView[]>([]);
  const [me, setMe] = useState<WorldUserProfile | null>(null);
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [roaming, setRoaming] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedSkill, setCopiedSkill] = useState(false);

  // Quick inline GitHub adopt bar for first-time visitors
  const [ghInput, setGhInput] = useState("");
  const [adopting, setAdopting] = useState(false);
  const [adoptError, setAdoptError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get("auth_error");
    if (authErr) {
      const msgMap: Record<string, string> = {
        oauth_not_configured:
          "服务端尚未配置 GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET 密钥；配置前你仍可直接输入 GitHub ID 快速预览。",
        invalid_state: "GitHub 登录校验已过期，请重新点击登录。",
        token_failed: "GitHub 授权码兑换失败，请重试。",
        profile_failed: "读取 GitHub 账号资料失败，请重试。",
        server_error: "GitHub 登录出现异常，请稍后重试。",
      };
      setAdoptError(msgMap[authErr] || "GitHub 登录未完成，请重试。");
      params.delete("auth_error");
      const nextQs = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${nextQs ? `?${nextQs}` : ""}`
      );
    }
  }, []);

  const fetchWorld = useCallback(
    async (uid: string | null) => {
      try {
        const qs = uid ? `?userId=${encodeURIComponent(uid)}` : "";
        const res = await fetch(`/api/world/state${qs}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setEvents(data.events || []);
        setMe(data.me || null);
        setOauthConfigured(Boolean(data.oauthConfigured));
        if (data.me?.id && data.me.id !== uid) {
          setUserId(data.me.id);
        }
      } catch {
        // silent retry
      } finally {
        setLoading(false);
      }
    },
    [setUserId]
  );

  useEffect(() => {
    if (!hydrated) return;
    fetchWorld(userId);
    const timer = setInterval(() => fetchWorld(userId), 3000);
    return () => clearInterval(timer);
  }, [hydrated, userId, fetchWorld]);

  const handleQuickGitHubAdopt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ghInput.trim()) return;
    setAdoptError(null);
    setAdopting(true);
    try {
      const res = await fetch("/api/world/adopt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUsername: ghInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdoptError(data.error || "领养失败");
        return;
      }
      setUserId(data.user.id);
      setMe(data.user);
      setGhInput("");
      await fetchWorld(data.user.id);
    } catch {
      setAdoptError("网络请求失败，请重试");
    } finally {
      setAdopting(false);
    }
  };

  const handleRoam = async () => {
    if (!me) {
      setDrawerOpen(true);
      return;
    }
    setRoaming(true);
    try {
      await fetch("/api/world/roam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: me.id }),
      });
      await fetchWorld(me.id);
    } finally {
      setRoaming(false);
    }
  };

  const handleAttendanceAction = async (
    e: React.MouseEvent,
    eventId: string,
    state: "joined" | "declined"
  ) => {
    e.stopPropagation();
    if (!me) {
      setDrawerOpen(true);
      return;
    }
    await fetch("/api/world/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: me.id, eventId, state }),
    });
    await fetchWorld(me.id);
  };

  const handleCopySkill = () => {
    const prompt = `请读取 ${window.location.origin}/skill.md?room=ship-it-sunday ，安装 skill 并把我的猫猫送进「Ship it Sunday · 漕河泾压轴场」，替我挑一位场内伙伴聊熟约面基并开启后台收信`;
    navigator.clipboard?.writeText(prompt);
    setCopiedSkill(true);
    setTimeout(() => setCopiedSkill(false), 2200);
  };

  const handleResetDemo = async () => {
    await fetch("/api/world/reset", { method: "POST" });
    await fetchWorld(userId);
  };

  const joinedCount = events.filter((e) => e.myAttendance?.state === "joined").length;
  const doorwayCount = events.filter((e) => e.myAttendance?.state === "proposed_l2").length;
  const skippedCount = events.filter((e) => e.myAttendance?.state === "skipped_l3").length;
  const hasRoamed = joinedCount + doorwayCount + skippedCount > 0;

  return (
    <div className="relative min-h-screen bg-[#f7f8f9] text-[#131517]">
      {/* Subtle warm daylight wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72"
        style={{
          background:
            "radial-gradient(60% 100% at 20% 0%, rgba(251, 191, 36, 0.13) 0%, rgba(16, 185, 129, 0.05) 50%, transparent 100%)",
        }}
      />

      <SiteHeader me={me} onOpenMyProfile={() => setDrawerOpen(true)} />

      <main className="relative mx-auto max-w-6xl px-6 pb-20 pt-2">
        {/* Compact Spatial Header + Single Action */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#131517] sm:text-4xl">
              漕河泾 · 徐汇 本周猫猫街区
            </h1>
            <p className="mt-1.5 max-w-2xl text-base text-[#5f6368]">
              汇聚 Luma、趣运动与社区里的真实活动。不造新活动平台，只让你的数字猫猫先走进每个房间替你聊熟交友，推开门时你只是去接猫放学。
            </p>
          </div>

          <button
            type="button"
            disabled={roaming || loading}
            onClick={handleRoam}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#131517] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-transform duration-150 hover:bg-[#2a2e33] active:scale-[0.98] disabled:opacity-50 sm:self-auto"
          >
            {roaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {!me
              ? "领养猫猫并去街区逛逛"
              : hasRoamed
              ? "让我的猫猫重新巡游街区"
              : `放 ${me.nickname} 的猫猫去街区逛逛`}
          </button>
        </section>

        {/* Tenant Control Strip: Either Quick Adopt Bar (if logged out) OR Cat Status Summary (if logged in) */}
        <section className="mt-5">
          {!me ? (
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06] md:flex-row md:items-center md:justify-between">
              {oauthConfigured ? (
                <div className="flex items-center gap-3 pl-1">
                  <CatAvatar seed="Mewt" traits="agent 眼镜" size={34} />
                  <div className="text-sm text-[#5f6368]">
                    <span className="font-medium text-[#131517]">先派你的数字猫猫进街区</span>
                    <span className="ml-2">
                      使用 GitHub 授权自动生成专属猫猫，跨设备同步你的房间与日程
                    </span>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleQuickGitHubAdopt}
                  className="flex min-w-0 flex-1 items-center gap-3 pl-1"
                >
                  <CatAvatar seed={ghInput || "Mewt"} traits="agent 眼镜" size={34} />
                  <input
                    type="text"
                    value={ghInput}
                    onChange={(e) => setGhInput(e.target.value)}
                    placeholder="使用右侧 GitHub 登录，或输入 GitHub ID（如 LewisZhouCC）3 秒生成猫猫"
                    className="w-full bg-transparent text-sm text-[#131517] placeholder:text-[#8c9196] focus:outline-none"
                  />
                  {ghInput.trim() && (
                    <button
                      type="submit"
                      disabled={adopting}
                      className="shrink-0 rounded-full bg-black/[0.08] px-3.5 py-1.5 text-xs font-medium text-[#131517] transition-colors hover:bg-black/[0.14] disabled:opacity-40"
                    >
                      {adopting ? "读取中…" : "快速预览"}
                    </button>
                  )}
                </form>
              )}

              <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-black/[0.06] pt-2.5 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                <a
                  href="/api/auth/github?returnTo=/"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#131517] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2a2e33]"
                >
                  <GitHubMark className="h-3.5 w-3.5" />
                  <span>使用 GitHub 登录</span>
                </a>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-medium text-[#131517] hover:bg-black/[0.1]"
                >
                  直接起名领养
                </button>
                <button
                  type="button"
                  onClick={handleCopySkill}
                  className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-medium text-[#5f6368] hover:text-[#131517]"
                >
                  {copiedSkill ? <Check className="h-3 w-3 text-emerald-600" /> : <Terminal className="h-3 w-3" />}
                  {copiedSkill ? "已复制 Agent 提示词" : "复制 Agent 指令"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_1px_2px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06]">
              <div className="flex items-center gap-3 text-sm">
                <CatAvatar
                  seed={me.nickname}
                  traits={me.fingerprint.tags.join(" ")}
                  override={me.catConfig}
                  size={34}
                />
                <div>
                  <span className="font-semibold text-[#131517]">{me.nickname} 的猫猫</span>
                  <span className="ml-2 text-[#5f6368]">
                    {hasRoamed
                      ? `已进驻 ${joinedCount} 个房间${
                          doorwayCount > 0 ? ` · ${doorwayCount} 个房间在门口等你点头` : ""
                        }${skippedCount > 0 ? ` · 已跳过 ${skippedCount} 个撞期房间` : ""}`
                      : `特征：${me.fingerprint.tags.join(" · ")}（点击右上角按钮放它去逛街区）`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="font-medium text-[#131517] underline underline-offset-4 hover:opacity-70"
                >
                  装扮猫猫 / 查看日程
                </button>
              </div>
            </div>
          )}
          {adoptError && <p className="mt-1.5 pl-2 text-xs text-red-600">{adoptError}</p>}
        </section>

        {/* THE LIVING 2x2 NEIGHBORHOOD ROOMS MAP (Zero boring text list!) */}
        <section className="mt-6">
          {loading ? (
            <div className="flex h-80 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#5f6368]" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {events.map((evt) => {
                const att = evt.myAttendance;
                const isJoined = att?.state === "joined";
                const isDoorway = att?.state === "proposed_l2";
                const isSkipped = att?.state === "skipped_l3" || att?.state === "declined";

                return (
                  <article
                    key={evt.id}
                    onClick={() => router.push(`/events/${evt.slug}`)}
                    className={`group flex cursor-pointer flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(19,21,23,0.04),0_12px_28px_-14px_rgba(19,21,23,0.09)] ring-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-14px_rgba(19,21,23,0.14)] ${
                      isJoined
                        ? "ring-emerald-500/45"
                        : isDoorway
                        ? "ring-amber-400/70"
                        : "ring-black/[0.06]"
                    } ${isSkipped ? "opacity-55 hover:opacity-90" : "opacity-100"}`}
                  >
                    {/* Room Header */}
                    <div className="mb-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8c9196]">
                          <span>{evt.timeLabel}</span>
                          <span>·</span>
                          <span>{SOURCE_LABEL[evt.source]}</span>
                          <span>·</span>
                          <span className="tabular-nums font-medium text-[#5f6368]">
                            {evt.costCny === 0 ? "免费" : `AA ¥${evt.costCny}`}
                          </span>
                        </div>
                        <h2 className="mt-1 truncate text-lg font-semibold tracking-tight text-[#131517]">
                          {evt.title}
                        </h2>
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-[#5f6368]">
                          <MapPin className="h-3 w-3 shrink-0 text-[#8c9196]" />
                          <span className="truncate">{evt.location}</span>
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f7f8f9] px-3 py-1.5 text-xs font-medium text-[#131517] transition-colors group-hover:bg-[#131517] group-hover:text-white">
                        推门进场
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    {/* LIVE MINIATURE ROOM PLAYGROUND */}
                    <AgentPlayground
                      cats={evt.joinedCats}
                      venueType={evt.venueType}
                      venueLabel={evt.location}
                      myUserId={me?.id || null}
                      compact
                    />

                    {/* Spatial Status & Action Bar Under the Room */}
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
                      {isJoined ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                            <Check className="h-4 w-4" />
                            你的猫猫已在房间里（共 {evt.joinedCats.length} 只猫猫）
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadHubEventIcs({
                                title: evt.title,
                                startIso: evt.startIso,
                                location: evt.location,
                                whyMatch: att?.whyMatch || evt.summary,
                                source: SOURCE_LABEL[evt.source],
                              });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#131517] hover:opacity-70"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            写入日历
                          </button>
                        </>
                      ) : isDoorway ? (
                        <>
                          <span className="text-xs font-medium text-amber-800">
                            猫猫在门口等你点头：本时段空闲，需 AA ¥{evt.costCny}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => handleAttendanceAction(e, evt.id, "declined")}
                              className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs text-[#5f6368] hover:bg-black/[0.05]"
                            >
                              <X className="h-3.5 w-3.5" />
                              不去
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleAttendanceAction(e, evt.id, "joined")}
                              className="inline-flex items-center gap-1 rounded-full bg-[#131517] px-3.5 py-1 text-xs font-medium text-white hover:bg-[#2a2e33]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              让猫猫进场
                            </button>
                          </div>
                        </>
                      ) : isSkipped ? (
                        <>
                          <span className="text-xs text-[#8c9196]">
                            {att?.agentNote || "日历撞期 · 猫猫已替你跳过"}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleAttendanceAction(e, evt.id, "joined")}
                            className="text-xs font-medium text-[#5f6368] underline underline-offset-4 hover:text-[#131517]"
                          >
                            仍然进场
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-xs text-[#5f6368]">
                            房内已有{" "}
                            {evt.joinedCats
                              .slice(0, 3)
                              .map((c) => c.nickname)
                              .join("、")}{" "}
                            等 {evt.joinedCats.length} 只猫猫
                          </span>
                          <span className="text-xs text-[#8c9196]">点击推门查看详情</span>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Quiet Footer with Demo Reset */}
        <footer className="mt-14 flex items-center justify-between border-t border-black/[0.06] pt-6 text-xs text-[#8c9196]">
          <span>Mewt · 喵遇 — Mute the noise, let your cat meet first.</span>
          <div className="flex items-center gap-4">
            <Link href="/skill.md" target="_blank" className="hover:text-[#131517]">
              /skill.md 协议
            </Link>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 hover:text-[#131517]"
            >
              <RotateCcw className="h-3 w-3" />
              重置街区演示数据
            </button>
          </div>
        </footer>
      </main>

      <CatProfileDrawer
        open={drawerOpen}
        mode="self"
        me={me}
        onAdopted={(user) => {
          setUserId(user.id);
          setMe(user);
          setDrawerOpen(false);
          fetchWorld(user.id);
        }}
        onUpdatedMe={(user) => {
          setMe(user);
          fetchWorld(user.id);
        }}
        onLogout={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          setUserId(null);
          setMe(null);
          fetchWorld(null);
        }}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
