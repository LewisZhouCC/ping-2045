"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Loader2,
  MapPin,
  MessageSquareQuote,
  RotateCcw,
  Terminal,
  Zap,
} from "lucide-react";
import type { Appointment, Participant } from "@/lib/types";
import { AgentPlayground } from "@/components/AgentPlayground";

function formatCountdownTo2200(): string {
  const now = new Date();
  const target = new Date(now);
  target.setHours(22, 0, 0, 0);
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return "00:00:00";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

export default function StagePage() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [llmMode, setLlmMode] = useState<"live" | "mock">("mock");
  const [joinUrl, setJoinUrl] = useState<string>("https://ping.lewiszhou.dev");
  const [countdown, setCountdown] = useState<string>("--:--:--");
  const [copiedSkill, setCopiedSkill] = useState(false);

  const [matching, setMatching] = useState(false);
  const [activeAppt, setActiveAppt] = useState<Appointment | null>(null);
  const [revealedTurns, setRevealedTurns] = useState<number>(0);
  const [cardRevealed, setCardRevealed] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/stage/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setParticipants(data.participants || []);
      setAppointments(data.appointments || []);
      setLlmMode(data.llmMode || "mock");

      setActiveAppt((prev) => {
        if (!prev) return data.appointments?.[0] || null;
        const fresh = (data.appointments || []).find((a: Appointment) => a.id === prev.id);
        return fresh || prev;
      });
    } catch {
      // ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setJoinUrl(window.location.origin);
    }
    setCountdown(formatCountdownTo2200());
    const clockTimer = setInterval(() => {
      setCountdown(formatCountdownTo2200());
    }, 1000);

    fetchState();
    const pollTimer = setInterval(fetchState, 2500);
    return () => {
      clearInterval(clockTimer);
      clearInterval(pollTimer);
    };
  }, [fetchState]);

  // Progressive dramatic reveal of Agent-to-Agent dialogue
  useEffect(() => {
    if (!activeAppt) {
      setRevealedTurns(0);
      setCardRevealed(false);
      return;
    }

    const total = activeAppt.dialogue.length;
    if (revealedTurns < total) {
      const t = setTimeout(() => {
        setRevealedTurns((n) => n + 1);
      }, 950);
      return () => clearTimeout(t);
    } else if (!cardRevealed) {
      const t = setTimeout(() => {
        setCardRevealed(true);
      }, 500);
      return () => clearTimeout(t);
    }
  }, [activeAppt, revealedTurns, cardRevealed]);

  const handleTriggerMatch = async () => {
    setError(null);
    setMatching(true);
    try {
      const res = await fetch("/api/stage/match", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "撮合失败");
        return;
      }
      setRevealedTurns(0);
      setCardRevealed(false);
      setActiveAppt(data.appointment);
      await fetchState();
    } catch {
      setError("请求失败，请检查服务状态");
    } finally {
      setMatching(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setError(null);
    try {
      await fetch("/api/stage/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keepHumans: false }),
      });
      setActiveAppt(null);
      setRevealedTurns(0);
      setCardRevealed(false);
      await fetchState();
    } finally {
      setResetting(false);
    }
  };

  const handleCopySkill = async () => {
    try {
      await navigator.clipboard.writeText(`${joinUrl}/skill.md`);
      setCopiedSkill(true);
      setTimeout(() => setCopiedSkill(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const waitingParticipants = participants.filter((p) => p.status === "waiting");
  const humanCount = participants.filter((p) => !p.isSeed).length;

  return (
    <div className="min-h-screen bg-[#0a0c10] text-slate-100">
      {/* Single-line compact stage navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a0c10]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-5">
            <h1 className="text-lg font-bold tracking-tight text-white">
              Ping! 20:45
              <span className="ml-2.5 text-sm font-normal text-slate-400">
                漕河泾黑客松相遇大厅
              </span>
            </h1>

            <div className="hidden items-center gap-4 border-l border-white/10 pl-5 text-sm text-slate-300 md:flex">
              <span>
                在场真人 <strong className="tabular-nums text-amber-400">{humanCount}</strong>
              </span>
              <span>
                等待撮合 <strong className="tabular-nums text-white">{waitingParticipants.length}</strong>
              </span>
              <span>
                模型 <strong className="text-emerald-400">{llmMode === "live" ? "胜算云实时推理" : "本地演示"}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5 text-sm">
            {/* 22:00 Ephemeral Burn Countdown */}
            <div className="hidden items-center gap-1.5 text-amber-300 lg:flex">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>距 22:00 散场即焚</span>
              <span className="font-semibold tabular-nums text-white">{countdown}</span>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-300 transition-colors duration-150 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              手机端
            </Link>

            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 text-slate-400 transition-colors duration-150 hover:text-white disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              清场重置
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: 2D Agent Playground (left 8 cols) + Action & Card Panel (right 4 cols) */}
      <main className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left 8 Columns: 2D Playground + Dual Entry Strip */}
        <section className="space-y-5 lg:col-span-8">
          <AgentPlayground
            participants={participants}
            activeAppt={activeAppt}
            revealedTurns={revealedTurns}
            cardRevealed={cardRevealed}
          />

          {/* Clean Dual-Entry Bar (Agent Protocol + Mobile QR) */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#12161e] p-5 md:grid-cols-12">
            {/* Personal Agent Entry */}
            <div className="flex flex-col justify-between md:col-span-7 md:border-r md:border-white/10 md:pr-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Terminal className="h-4 w-4 text-amber-400" />
                  自带 Personal Agent 的极客（零填表接入）
                </div>
                <p className="mt-1.5 text-sm text-slate-400">
                  把协议地址直接丢给你的 Claude、Cursor 或 OpenClaw，它只会在本地按黑客松透镜抽取 3 个非敏感标签入池。
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0a0c10] px-3.5 py-2.5 text-sm">
                <code className="truncate text-amber-300">{joinUrl}/skill.md</code>
                <button
                  type="button"
                  onClick={handleCopySkill}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:text-white"
                >
                  {copiedSkill ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSkill ? "已复制" : "复制地址"}
                </button>
              </div>
            </div>

            {/* Mobile QR Fallback Entry */}
            <div className="flex items-center gap-4 md:col-span-5 md:pl-1">
              <div className="shrink-0 rounded-xl bg-white p-2">
                <QRCodeSVG value={joinUrl} size={84} level="M" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">现场观众 15 秒扫码托管</div>
                <p className="mt-1 text-sm text-slate-400">
                  不收微信，不建档案，今晚 22:00 散场自动清空。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right 4 Columns: Primary Trigger + Revealed Appointment Card */}
        <section className="flex flex-col space-y-5 lg:col-span-4">
          <button
            type="button"
            disabled={matching || waitingParticipants.length < 2}
            onClick={handleTriggerMatch}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-4 text-base font-semibold text-slate-950 transition-colors duration-150 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {matching ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                正在派遣双 Agent 后台碰瓷…
              </>
            ) : (
              <>
                <Zap className="h-5 w-5" />
                触发一轮 Agent 后台碰瓷
              </>
            )}
          </button>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Revealed Deterministic Appointment Card */}
          <div className="flex-1 rounded-2xl border border-white/10 bg-[#12161e] p-5">
            {activeAppt && cardRevealed ? (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
                  <div className="text-lg font-bold text-white">
                    {activeAppt.userANickname}
                    <span className="mx-2 text-amber-400">×</span>
                    <span className="text-amber-300">{activeAppt.userBNickname}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums text-amber-300">
                    <Clock className="h-4 w-4" />
                    {activeAppt.meetingTime}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-sm text-slate-300">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{activeAppt.meetingSpot}</span>
                </div>

                <div className="border-l-2 border-amber-400 pl-3.5">
                  <div className="text-xs font-medium text-amber-300">为什么他们的 Agent 决定安排见面</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-100">
                    {activeAppt.resonanceReason}
                  </p>
                </div>

                <div className="border-t border-white/10 pt-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                    <MessageSquareQuote className="h-3.5 w-3.5 text-amber-400" />
                    破冰第一句
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-200">{activeAppt.icebreaker}</p>
                </div>

                {/* Live Mutual Confirmation Status */}
                <div className="flex items-center justify-between border-t border-white/10 pt-3.5 text-sm">
                  <span className={activeAppt.statusA === "accepted" ? "text-emerald-400" : "text-slate-400"}>
                    {activeAppt.userANickname}：{activeAppt.statusA === "accepted" ? "已赴约" : "等待点头"}
                  </span>
                  <span className={activeAppt.statusB === "accepted" ? "text-emerald-400" : "text-slate-400"}>
                    {activeAppt.userBNickname}：{activeAppt.statusB === "accepted" ? "已赴约" : "等待点头"}
                  </span>
                </div>

                {activeAppt.statusA === "accepted" && activeAppt.statusB === "accepted" && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-sm font-medium text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    双方已双向确认 · 穿着线索与接头暗号已发至双方手机
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-slate-300">
                  {activeAppt ? "两只 Agent 正在大厅中央交锋，马上交付赴约卡…" : "点击上方按钮，让两只 Agent 自动走向彼此"}
                </p>
                <p className="mt-1.5 text-sm text-slate-500">
                  自动屏蔽“AI / 编程”等废话标签，只挖非显性共鸣
                </p>
              </div>
            )}
          </div>

          {/* Compact History Selector */}
          {appointments.length > 1 && (
            <div className="rounded-2xl border border-white/10 bg-[#12161e] p-4">
              <div className="mb-2 text-xs font-medium text-slate-400">本场已撮合 ({appointments.length})</div>
              <div className="space-y-1.5">
                {appointments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setActiveAppt(a);
                      setRevealedTurns(a.dialogue.length);
                      setCardRevealed(true);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 ${
                      activeAppt?.id === a.id
                        ? "bg-amber-400/15 text-white"
                        : "text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    <span>
                      {a.userANickname} × {a.userBNickname}
                    </span>
                    <span className="text-xs text-slate-400">
                      {a.statusA === "accepted" && a.statusB === "accepted" ? "已双向成约" : "待确认"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
