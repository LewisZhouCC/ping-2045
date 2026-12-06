"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { EnrichedProposal, EventSource, HubEvent, RegisteredAgent } from "@/lib/hub-types";
import { downloadHubEventIcs } from "@/lib/ics";
import { CatAvatar } from "@/components/CatAvatar";

const SOURCE_LABEL: Record<EventSource, string> = {
  luma: "Luma",
  quyundong: "趣运动",
  host_direct: "主办方直连",
  community_crawl: "社区聚合",
};

const COVER_BY_LENS: Record<string, string> = {
  hackathon: "/events/hackathon.jpg",
  sports: "/events/badminton.jpg",
  salon: "/events/coffee.jpg",
  photo: "/events/filmwalk.jpg",
};

// Resident cat attendees per event lens so every event immediately feels alive with Personal Agent cats
const EVENT_RESIDENT_CATS: Record<string, Array<{ name: string; traits: string }>> = {
  hackathon: [
    { name: "林屿", traits: "极简 cli 眼镜" },
    { name: "Momo", traits: "设计 针织 围巾" },
    { name: "阿凯", traits: "go 耳机" },
    { name: "Sylvia", traits: "咖啡 笔记" },
    { name: "Zero", traits: "agent 眼镜" },
  ],
  sports: [
    { name: "阿凯", traits: "羽毛球 运动 围巾" },
    { name: "Kira", traits: "耳机 运动" },
    { name: "大白", traits: "眼镜 代码" },
  ],
  salon: [
    { name: "Sylvia", traits: "咖啡 手冲" },
    { name: "Momo", traits: "读书 围巾" },
    { name: "北辰", traits: "眼镜 咖啡" },
  ],
  photo: [
    { name: "林屿", traits: "胶片 相机" },
    { name: "阿橙", traits: "胶片 围巾" },
    { name: "Yuki", traits: "相机 咖啡" },
  ],
};

function getDateBadge(timeLabel: string): { day: string; sub: string } {
  if (timeLabel.includes("今天")) return { day: "今天", sub: "周日" };
  if (timeLabel.includes("周二")) return { day: "12月8日", sub: "周二" };
  if (timeLabel.includes("周三")) return { day: "12月9日", sub: "周三" };
  if (timeLabel.includes("周四")) return { day: "12月10日", sub: "周四" };
  if (timeLabel.includes("周五")) return { day: "12月11日", sub: "周五" };
  if (timeLabel.includes("周六")) return { day: "12月12日", sub: "周六" };
  return { day: "本周", sub: "线下" };
}

export default function EncounterHubHomePage() {
  const [events, setEvents] = useState<HubEvent[]>([]);
  const [agents, setAgents] = useState<RegisteredAgent[]>([]);
  const [proposals, setProposals] = useState<EnrichedProposal[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [injecting, setInjecting] = useState(false);
  const [useCliAgent, setUseCliAgent] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);

  const fetchHub = useCallback(async () => {
    try {
      const res = await fetch("/api/hub/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setEvents(data.events || []);
      setAgents(data.agents || []);
      setProposals(data.proposals || []);
      setSelectedAgentId((prev) => {
        if (prev && (data.agents || []).some((a: RegisteredAgent) => a.id === prev)) {
          return prev;
        }
        const cliAgent = (data.agents || []).find((a: RegisteredAgent) => a.id !== "agt_lewis_demo");
        return cliAgent?.id || data.agents?.[0]?.id || "";
      });
    } catch {
      // silent retry
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHub();
    const timer = setInterval(fetchHub, 2000);
    return () => clearInterval(timer);
  }, [fetchHub]);

  const activeAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];
  const isCliConnected = agents.some(
    (a) => a.id !== "agt_lewis_demo" && Date.now() - a.lastSeenAt < 15000
  );

  const handleDispatch = async () => {
    setDispatching(true);
    try {
      await fetch("/api/hub/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: activeAgent?.id,
          simulateDemoAgent: !useCliAgent,
        }),
      });
      await fetchHub();
    } finally {
      setDispatching(false);
    }
  };

  const handleInjectEvent = async () => {
    setInjecting(true);
    try {
      await fetch("/api/hub/events", { method: "POST" });
      await fetchHub();
    } finally {
      setInjecting(false);
    }
  };

  const handleReset = async () => {
    await fetch("/api/hub/reset", { method: "POST" });
    setShowSkipped(false);
    await fetchHub();
  };

  const handleHumanDecision = async (
    proposalId: string,
    humanDecision: "accepted" | "cancelled" | "declined"
  ) => {
    await fetch(`/api/agent/proposals/${proposalId}/act`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ humanDecision }),
    });
    await fetchHub();
  };

  const agentProposals = activeAgent
    ? proposals.filter((p) => p.agentId === activeAgent.id)
    : [];
  const proposalByEvent = new Map(agentProposals.map((p) => [p.eventId, p]));

  const skippedEvents = events.filter((e) => proposalByEvent.get(e.id)?.status === "l3_silent_skip");
  const visibleEvents = events.filter((e) => proposalByEvent.get(e.id)?.status !== "l3_silent_skip");
  const pendingCount = agentProposals.filter((p) => p.status === "pending_agent").length;
  const hasDispatched = agentProposals.length > 0;

  return (
    <div className="relative min-h-screen bg-[#f7f8f9] text-[#131517]">
      {/* Subtle Luma-style top ambient light wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80"
        style={{
          background:
            "radial-gradient(60% 100% at 15% 0%, rgba(251, 191, 36, 0.14) 0%, rgba(244, 114, 182, 0.06) 45%, transparent 100%)",
        }}
      />

      {/* Clean Single-Line Luma Header */}
      <header className="relative mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2.5 text-[#131517]">
          <CatAvatar seed={activeAgent?.ownerName || "Lewis"} traits="agent 眼镜" size={32} />
          <span className="text-lg font-semibold tracking-tight">Mewt</span>
          <span className="text-sm font-normal text-[#8c9196]">喵遇</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm text-[#5f6368]">
          <Link href="/stage" className="transition-colors duration-150 hover:text-[#131517]">
            猫猫游乐场
          </Link>
          <Link
            href="/event/ship-it-sunday"
            className="transition-colors duration-150 hover:text-[#131517]"
          >
            现场入池
          </Link>
          <Link
            href="/skill.md"
            target="_blank"
            className="transition-colors duration-150 hover:text-[#131517]"
          >
            skill.md
          </Link>
          {hasDispatched && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[#8c9196] transition-colors duration-150 hover:text-[#131517]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </button>
          )}
        </nav>
      </header>

      <main className="relative mx-auto max-w-4xl px-6 pb-24 pt-6">
        {/* Clean Luma Page Title & Single Control Row */}
        <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-[#131517]">
              本周相遇
            </h1>
            <p className="mt-2 max-w-lg text-base text-[#5f6368]">
              聚合 Luma、趣运动与线下活动，由你的 Personal Agent 替你派出猫猫去探路与赴约。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={dispatching || loading}
              onClick={handleDispatch}
              className="inline-flex items-center gap-2 rounded-full bg-[#131517] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-transform duration-150 hover:bg-[#2a2e33] active:scale-[0.98] disabled:opacity-50"
            >
              {dispatching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {hasDispatched ? "同步新活动" : "让 Agent 筛选本周活动"}
            </button>
          </div>
        </section>

        {/* Subtle Agent Mode & Add-Event Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4 text-sm text-[#5f6368]">
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-full bg-black/[0.04] p-0.5">
              <button
                type="button"
                onClick={() => setUseCliAgent(false)}
                className={`rounded-full px-3 py-1 text-sm transition-colors duration-150 ${
                  !useCliAgent ? "bg-white font-medium text-[#131517] shadow-xs" : "text-[#5f6368]"
                }`}
              >
                即时演示
              </button>
              <button
                type="button"
                onClick={() => setUseCliAgent(true)}
                className={`rounded-full px-3 py-1 text-sm transition-colors duration-150 ${
                  useCliAgent ? "bg-white font-medium text-[#131517] shadow-xs" : "text-[#5f6368]"
                }`}
              >
                终端 Agent{isCliConnected ? " · 在线" : ""}
              </button>
            </div>

            {pendingCount > 0 && (
              <span className="text-sm text-[#5f6368]">
                正在等待终端 Agent 拉取（{pendingCount}）…
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleInjectEvent}
            disabled={injecting}
            className="inline-flex items-center gap-1 text-sm text-[#5f6368] transition-colors duration-150 hover:text-[#131517] disabled:opacity-50"
          >
            {injecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            注入一条新活动
          </button>
        </div>

        {/* Luma Signature Timeline + White Cards with 1:1 Cover & Attending Cats */}
        <section className="mt-8">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#5f6368]" />
            </div>
          ) : (
            <div className="space-y-6">
              {visibleEvents.map((evt) => {
                const date = getDateBadge(evt.timeLabel);
                const p = proposalByEvent.get(evt.id);
                const isL1 = p?.status === "l1_auto_booked";
                const isL2 = p?.status === "l2_need_confirm";
                const isCancelled =
                  p?.humanDecision === "cancelled" || p?.humanDecision === "declined";
                const isConfirmed = p?.humanDecision === "accepted";

                const baseCats = EVENT_RESIDENT_CATS[evt.lens] || EVENT_RESIDENT_CATS.hackathon;
                const myCatJoined = isConfirmed && !isCancelled;
                const displayCats = myCatJoined
                  ? [
                      {
                        name: `${activeAgent?.ownerName || "Lewis"} (你)`,
                        traits: activeAgent?.interests.join(" ") || "agent 眼镜",
                      },
                      ...baseCats,
                    ]
                  : baseCats;

                const coverSrc = COVER_BY_LENS[evt.lens] || "/events/hackathon.jpg";

                return (
                  <div
                    key={evt.id}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-[108px_1fr] sm:gap-6"
                  >
                    {/* Left Timeline Date Column */}
                    <div className="pt-1 sm:text-left">
                      <div className="text-base font-semibold text-[#131517]">{date.day}</div>
                      <div className="text-sm text-[#8c9196]">{date.sub}</div>
                    </div>

                    {/* Right Pure White Luma Card */}
                    <article
                      className={`rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(19,21,23,0.04),0_8px_24px_-12px_rgba(19,21,23,0.08)] ring-1 ring-black/[0.05] transition-opacity duration-200 ${
                        isCancelled ? "opacity-55" : "opacity-100"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-sm text-[#8c9196]">
                            <span>{evt.timeLabel}</span>
                            <span>·</span>
                            <span>{SOURCE_LABEL[evt.source]}</span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {evt.costCny === 0 ? "免费" : `AA ¥${evt.costCny}`}
                            </span>
                          </div>

                          <h2 className="mt-1.5 text-xl font-semibold leading-snug tracking-tight text-[#131517]">
                            {evt.title}
                          </h2>

                          <div className="mt-2 flex items-center gap-1.5 text-sm text-[#5f6368]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8c9196]" />
                            <span className="truncate">{evt.location}</span>
                          </div>

                          {/* Attending Cats Row — Personal Agent Avatars */}
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <div className="flex items-center -space-x-2">
                              {displayCats.slice(0, 5).map((cat) => (
                                <div
                                  key={cat.name}
                                  title={cat.name}
                                  className="rounded-full bg-[#f7f8f9] p-0.5 ring-2 ring-white"
                                >
                                  <CatAvatar seed={cat.name} traits={cat.traits} size={30} />
                                </div>
                              ))}
                            </div>
                            <span className="text-sm text-[#5f6368]">
                              {displayCats
                                .slice(0, 2)
                                .map((c) => c.name)
                                .join("、")}
                              等 {displayCats.length} 只猫猫在场
                            </span>
                          </div>
                        </div>

                        {/* 1:1 Square Editorial Event Cover */}
                        <Link
                          href={`/stage?event=${evt.slug}`}
                          className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#eef0f2] sm:h-28 sm:w-28"
                        >
                          <img
                            src={coverSrc}
                            alt={evt.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>
                      </div>

                      {/* Agent Decision & Action Footer */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5 text-sm">
                        {!p && (
                          <>
                            <span className="text-[#8c9196]">等待你的 Agent 评估</span>
                            <Link
                              href={`/stage?event=${evt.slug}`}
                              className="inline-flex items-center gap-1 font-medium text-[#131517] transition-opacity duration-150 hover:opacity-70"
                            >
                              进入猫猫游乐场
                              <ArrowUpRight className="h-4 w-4" />
                            </Link>
                          </>
                        )}

                        {p && p.status === "pending_agent" && (
                          <span className="text-[#5f6368]">已推送给终端 Agent，等待本地日历校验…</span>
                        )}

                        {p && (isL1 || isL2) && isCancelled && (
                          <span className="text-[#8c9196]">已取消，偏好已同步给你的 Agent</span>
                        )}

                        {p && (isL1 || isL2) && !isCancelled && isConfirmed && (
                          <>
                            <div className="flex items-center gap-2 font-medium text-emerald-700">
                              <Check className="h-4 w-4" />
                              <span>
                                {isL1
                                  ? "Agent 已替你自动报名，你的猫猫已入场"
                                  : "已确认赴约，你的猫猫已入场"}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-4">
                              <button
                                type="button"
                                onClick={() =>
                                  downloadHubEventIcs({
                                    title: evt.title,
                                    startIso: evt.startIso,
                                    location: evt.location,
                                    whyMatch: p.whyMatch,
                                    source: SOURCE_LABEL[evt.source],
                                  })
                                }
                                className="inline-flex items-center gap-1.5 font-medium text-[#131517] transition-opacity duration-150 hover:opacity-70"
                              >
                                <CalendarPlus className="h-4 w-4" />
                                写入日历
                              </button>

                              <Link
                                href={`/stage?event=${evt.slug}`}
                                className="inline-flex items-center gap-1 font-medium text-[#131517] transition-opacity duration-150 hover:opacity-70"
                              >
                                去游乐场看猫猫
                                <ArrowUpRight className="h-4 w-4" />
                              </Link>

                              <button
                                type="button"
                                onClick={() => handleHumanDecision(p.id, "cancelled")}
                                className="text-[#8c9196] transition-colors duration-150 hover:text-[#131517]"
                              >
                                取消
                              </button>
                            </div>
                          </>
                        )}

                        {p && isL2 && !isCancelled && !isConfirmed && (
                          <>
                            <span className="text-[#5f6368]">
                              {p.whyMatch} 本时段空闲，是否赴约？
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleHumanDecision(p.id, "declined")}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[#5f6368] transition-colors duration-150 hover:text-[#131517]"
                              >
                                <X className="h-4 w-4" />
                                跳过
                              </button>
                              <button
                                type="button"
                                onClick={() => handleHumanDecision(p.id, "accepted")}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#131517] px-4 py-1.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#2a2e33]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                我赴约（¥{evt.costCny}）
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quiet Collapsed Footer for L3 Silently Skipped Events */}
          {skippedEvents.length > 0 && (
            <div className="mt-10 border-t border-black/[0.06] pt-6">
              <button
                type="button"
                onClick={() => setShowSkipped((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm text-[#8c9196] transition-colors duration-150 hover:text-[#131517]"
              >
                <span>你的 Agent 已为你静默跳过 {skippedEvents.length} 场撞期活动</span>
                {showSkipped ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showSkipped && (
                <div className="mt-3 space-y-2 text-sm text-[#5f6368]">
                  {skippedEvents.map((evt) => {
                    const p = proposalByEvent.get(evt.id);
                    return (
                      <div
                        key={evt.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 px-4 py-3 ring-1 ring-black/[0.04]"
                      >
                        <span className="line-through text-[#8c9196]">{evt.title}</span>
                        <span>{p?.agentNote || "本地日历撞期，已静默拦截"}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
