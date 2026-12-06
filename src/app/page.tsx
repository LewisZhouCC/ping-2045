"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type { EnrichedProposal, EventSource, HubEvent, RegisteredAgent } from "@/lib/hub-types";
import { downloadHubEventIcs } from "@/lib/ics";

const SOURCE_LABEL: Record<EventSource, string> = {
  luma: "Luma",
  quyundong: "趣运动",
  host_direct: "主办方直连",
  community_crawl: "社区抓取",
};

export default function EncounterHubHomePage() {
  const [events, setEvents] = useState<HubEvent[]>([]);
  const [agents, setAgents] = useState<RegisteredAgent[]>([]);
  const [proposals, setProposals] = useState<EnrichedProposal[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [injecting, setInjecting] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [useCliAgent, setUseCliAgent] = useState(false);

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
        // Prefer live CLI agent if connected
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
    setShowLogs(false);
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
  const deliveredCards = agentProposals.filter(
    (p) => p.status === "l1_auto_booked" || p.status === "l2_need_confirm"
  );
  const droppedProposals = agentProposals.filter((p) => p.status === "l3_silent_skip");
  const pendingProposals = agentProposals.filter((p) => p.status === "pending_agent");
  const hasDispatched = agentProposals.length > 0;

  return (
    <div className="min-h-screen bg-[#0a0c10] text-slate-100">
      {/* Minimal Single-Line Header */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-7">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-white transition-opacity duration-200 hover:opacity-85"
        >
          Ping! 2045
        </Link>

        <nav className="flex items-center gap-6 text-sm text-slate-400">
          <Link
            href="/stage"
            className="transition-colors duration-200 hover:text-white"
          >
            2D 游乐场
          </Link>
          <Link
            href="/event/ship-it-sunday"
            className="transition-colors duration-200 hover:text-white"
          >
            单场入池
          </Link>
          <Link
            href="/skill.md"
            target="_blank"
            className="transition-colors duration-200 hover:text-amber-300"
          >
            skill.md
          </Link>
          {hasDispatched && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-slate-500 transition-colors duration-200 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </button>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-20 pt-6">
        {/* Monumental Opening Headline */}
        <section className="max-w-3xl">
          <h1 className="text-4xl font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-5xl">
            把找活动交给 Agent，你只管赴约。
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-400">
            聚合 Luma、趣运动与线下主办方，由你的 Personal Agent 在本地筛掉撞期与噪声，只留下值得出门的那一场。
          </p>
        </section>

        {/* Stage 1: Clean Upstream Event Feed (Compact typographic rows, zero card-in-card clutter) */}
        <section className="mt-12">
          <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
            <h2 className="text-sm font-medium text-slate-300">
              当前聚合的线下活动（{events.length}）
            </h2>
            <button
              type="button"
              onClick={handleInjectEvent}
              disabled={injecting}
              className="inline-flex items-center gap-1 text-sm text-slate-400 transition-colors duration-200 hover:text-amber-300 disabled:opacity-50"
            >
              {injecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              注入一条新活动
            </button>
          </div>

          {loading ? (
            <div className="flex h-36 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
            </div>
          ) : (
            <ul className="divide-y divide-white/8">
              {events.map((evt) => {
                const p = proposalByEvent.get(evt.id);
                const isDropped = p?.status === "l3_silent_skip";
                const isL1 = p?.status === "l1_auto_booked";
                const isL2 = p?.status === "l2_need_confirm";
                const isPending = p?.status === "pending_agent";

                return (
                  <li
                    key={evt.id}
                    className={`flex flex-col justify-between gap-2 py-4 transition-opacity duration-200 sm:flex-row sm:items-center ${
                      isDropped ? "opacity-35" : "opacity-100"
                    }`}
                  >
                    <div className="flex min-w-0 items-baseline gap-4">
                      <span className="w-20 shrink-0 text-sm text-slate-500">
                        {SOURCE_LABEL[evt.source]}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`text-base font-medium ${
                            isDropped ? "line-through text-slate-400" : "text-white"
                          }`}
                        >
                          {evt.title}
                        </span>
                        <span className="ml-3 text-sm text-slate-400">
                          {evt.timeLabel} · {evt.district}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 text-sm tabular-nums">
                      {!p && (
                        <span className="text-slate-400">
                          {evt.costCny === 0 ? "免费" : `AA ¥${evt.costCny}`}
                        </span>
                      )}
                      {isPending && (
                        <span className="text-sky-300">已推送至 Agent 收件箱…</span>
                      )}
                      {isDropped && (
                        <span className="text-slate-400">日历撞期 · 已静默拦截</span>
                      )}
                      {isL1 && (
                        <span className="font-medium text-emerald-400">
                          Agent 已自动报名
                        </span>
                      )}
                      {isL2 && (
                        <span className="font-medium text-amber-300">
                          已发赴约卡（¥{evt.costCny}）
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Single Primary Action Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={dispatching || loading}
                onClick={handleDispatch}
                className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-semibold text-zinc-950 transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50"
              >
                {dispatching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {hasDispatched
                  ? "推送新增活动给 Agent"
                  : `让 ${activeAgent?.ownerName || "我的"} Agent 筛选这 ${events.length} 场活动`}
              </button>

              {pendingProposals.length > 0 && (
                <span className="text-sm text-sky-300">
                  等待终端 Agent 拉取 ({pendingProposals.length})…
                </span>
              )}
            </div>

            {/* Subtle segmented mode switch instead of cluttered buttons */}
            <div className="inline-flex items-center rounded-full border border-white/10 bg-[#12161e] p-1 text-sm">
              <button
                type="button"
                onClick={() => setUseCliAgent(false)}
                className={`rounded-full px-3.5 py-1 transition-colors duration-150 ${
                  !useCliAgent ? "bg-white/12 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                即时演示
              </button>
              <button
                type="button"
                onClick={() => setUseCliAgent(true)}
                className={`rounded-full px-3.5 py-1 transition-colors duration-150 ${
                  useCliAgent ? "bg-white/12 text-white" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                终端真实 Agent{isCliConnected ? " · 在线" : ""}
              </button>
            </div>
          </div>
        </section>

        {/* Stage 2: The Quiet Human Outcome — Only High-Certainty Cards */}
        {deliveredCards.length > 0 && (
          <section className="mt-16 border-t border-white/10 pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                你的 Agent 为你敲定了 {deliveredCards.length} 场见面
              </h2>
              {droppedProposals.length > 0 && (
                <p className="text-sm text-slate-400">
                  已为你静默拦截 {droppedProposals.length} 场撞期活动
                </p>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {deliveredCards.map((p) => {
                const isL1 = p.status === "l1_auto_booked";
                const isCancelled =
                  p.humanDecision === "cancelled" || p.humanDecision === "declined";
                const isConfirmed = p.humanDecision === "accepted";

                return (
                  <article
                    key={p.id}
                    className={`flex flex-col justify-between rounded-3xl p-7 transition-opacity duration-200 ${
                      isCancelled
                        ? "bg-[#12161e]/50 opacity-50"
                        : "bg-[#12161e] ring-1 ring-white/10"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <span
                          className={
                            isL1 ? "font-medium text-emerald-400" : "font-medium text-amber-300"
                          }
                        >
                          {isL1 ? "已自动报名 · 不去再取消" : "等你点头 · 二选一"}
                        </span>
                        <span className="text-slate-500">
                          {SOURCE_LABEL[p.event.source]}
                        </span>
                      </div>

                      <h3 className="mt-3 text-xl font-semibold leading-snug text-white">
                        {p.event.title}
                      </h3>

                      <p className="mt-2 text-sm text-slate-400">
                        {p.event.timeLabel} · {p.event.location}
                        {p.event.costCny > 0 ? ` · AA ¥${p.event.costCny}` : ""}
                      </p>

                      <p className="mt-5 text-base leading-relaxed text-slate-200">
                        {p.whyMatch}
                        {isL1
                          ? " 我查了你本地日历正好空闲，已直接替你占位。"
                          : " 本地日历空闲，你点头我就帮你锁位并写入日程。"}
                      </p>
                    </div>

                    <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-white/8 pt-5">
                      {isCancelled ? (
                        <span className="text-sm text-slate-400">
                          已取消，偏好已反馈给你的 Agent
                        </span>
                      ) : isConfirmed ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              downloadHubEventIcs({
                                title: p.event.title,
                                startIso: p.event.startIso,
                                location: p.event.location,
                                whyMatch: p.whyMatch,
                                source: SOURCE_LABEL[p.event.source],
                              })
                            }
                            className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors duration-150 hover:bg-amber-300"
                          >
                            <CalendarPlus className="h-4 w-4" />
                            写入日历 (.ics)
                          </button>

                          {p.event.hasPlayground && (
                            <Link
                              href="/stage"
                              className="inline-flex items-center gap-1 text-sm font-medium text-amber-300 transition-colors duration-150 hover:text-amber-200"
                            >
                              进入 2D 碰瓷游乐场
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => handleHumanDecision(p.id, "cancelled")}
                            className="ml-auto text-sm text-slate-500 transition-colors duration-150 hover:text-slate-200"
                          >
                            取消报名
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleHumanDecision(p.id, "accepted")}
                            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors duration-150 hover:bg-amber-300"
                          >
                            <Check className="h-4 w-4" />
                            我赴约
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHumanDecision(p.id, "declined")}
                            className="inline-flex items-center gap-1 px-3 py-2 text-sm text-slate-400 transition-colors duration-150 hover:text-white"
                          >
                            <X className="h-4 w-4" />
                            下次
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Quiet Collapsible Technical Audit Drawer (Hidden by default so stage stays spotless) */}
        {hasDispatched && (
          <section className="mt-12">
            <button
              type="button"
              onClick={() => setShowLogs((v) => !v)}
              className="inline-flex items-center gap-2 text-sm text-slate-500 transition-colors duration-150 hover:text-slate-300"
            >
              <Terminal className="h-4 w-4" />
              查看 Personal Agent 本地决策日志（{agentProposals.length}）
              {showLogs ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showLogs && (
              <div className="mt-4 divide-y divide-white/8 rounded-2xl bg-[#12161e] px-5 py-2 text-sm">
                {agentProposals.map((p) => (
                  <div key={p.id} className="py-3">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-white">{p.event.title}</span>
                      <span className="tabular-nums text-slate-400">
                        匹配 {p.matchScore}% · {p.autonomyLevel || "待拉取"}
                      </span>
                    </div>
                    {p.agentNote && (
                      <p className="mt-1 text-slate-400">{p.agentNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
