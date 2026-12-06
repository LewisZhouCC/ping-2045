"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Link2,
  Loader2,
  Monitor,
  Radio,
  RotateCcw,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import type { Participant, PublicAppointmentView } from "@/lib/types";
import { AppointmentCard } from "@/components/AppointmentCard";

const STORAGE_KEY = "ping2045_user_id";

export default function HomePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [appointment, setAppointment] = useState<PublicAppointmentView | null>(null);
  const [waitingCount, setWaitingCount] = useState<number>(0);
  const [hydrating, setHydrating] = useState(true);

  // Form states
  const [nickname, setNickname] = useState("");
  const [appearance, setAppearance] = useState("");
  const [rawBio, setRawBio] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [matchingNow, setMatchingNow] = useState(false);
  const [responding, setResponding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMe = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/me?id=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (res.status === 404) {
        localStorage.removeItem(STORAGE_KEY);
        setUserId(null);
        setParticipant(null);
        setAppointment(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setParticipant(data.participant);
      setWaitingCount(data.waitingCount || 0);
      setAppointment(data.appointment || null);
    } catch {
      // silent polling retry
    } finally {
      setHydrating(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setUserId(saved);
      fetchMe(saved);
    } else {
      setHydrating(false);
    }
  }, [fetchMe]);

  useEffect(() => {
    if (!userId) return;
    const timer = setInterval(() => {
      fetchMe(userId);
    }, 3000);
    return () => clearInterval(timer);
  }, [userId, fetchMe]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, appearance, rawBio, sourceUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "提交失败");
        return;
      }
      localStorage.setItem(STORAGE_KEY, data.participant.id);
      setUserId(data.participant.id);
      setParticipant(data.participant);
      fetchMe(data.participant.id);
    } catch {
      setError("网络开小差了，请再试一次");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (decision: "accepted" | "declined") => {
    if (!appointment || !userId) return;
    setResponding(true);
    try {
      await fetch(`/api/appointments/${appointment.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, decision }),
      });
      await fetchMe(userId);
    } finally {
      setResponding(false);
    }
  };

  const handleTriggerMatchSelf = async () => {
    if (!userId) return;
    setMatchingNow(true);
    setError(null);
    try {
      const res = await fetch("/api/stage/match", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "暂时没找到可撮合的对象");
      } else {
        await fetchMe(userId);
      }
    } catch {
      setError("撮合请求失败");
    } finally {
      setMatchingNow(false);
    }
  };

  const handleResetLocal = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUserId(null);
    setParticipant(null);
    setAppointment(null);
    setError(null);
  };

  const fillQuickDemo = () => {
    setNickname("Lewis");
    setAppearance("黑色卫衣 + 银色 MacBook");
    setRawBio(
      "我的 Personal Agent 帮我报名了今天这场漕河泾活动，所以我才站在这里。想把高阻力的主动社交反转成低阻力的被动赴约。"
    );
    setSourceUrl("");
  };

  if (hydrating) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-5 py-7">
      <div>
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 font-mono text-sm font-bold text-amber-400 ring-1 ring-amber-400/30">
              P!
            </span>
            <div>
              <div className="font-mono text-sm font-semibold tracking-wide text-white">
                PING! 20:45
              </div>
              <div className="text-[11px] text-zinc-400">Ship it Sunday · 漕河泾相遇实验</div>
            </div>
          </div>
          <Link
            href="/stage"
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-zinc-300 transition hover:border-amber-400/40 hover:text-amber-300"
          >
            <Monitor className="h-3 w-3" />
            大屏控制台
          </Link>
        </header>

        {/* STATE 1: Intake Form */}
        {!participant && (
          <section className="mt-7">
            <h1 className="text-2xl font-semibold leading-snug tracking-tight text-white">
              把散场后的 15 分钟托管给你的 Agent
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              当前透镜：黑客松（仅提取工程与项目切面）。不收微信号，不建长期档案，今晚 22:00 散场自动清空。
            </p>
            <div className="mt-3 border-l-2 border-amber-400/60 pl-3 text-xs text-slate-400">
              自带 Personal Agent？把{" "}
              <a
                href="/skill.md"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-amber-300 underline decoration-amber-400/40 underline-offset-4 hover:text-amber-200"
              >
                /skill.md
              </a>{" "}
              丢给它即可零填表接入。
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">怎么称呼你 *</label>
                  <button
                    type="button"
                    onClick={fillQuickDemo}
                    className="text-[11px] text-amber-400/80 hover:text-amber-300"
                  >
                    填入示例
                  </button>
                </div>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="昵称 / 英文名"
                  className="w-full rounded-2xl border border-white/10 bg-zinc-900/90 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  今晚在现场怎么一眼认出你 *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={appearance}
                  onChange={(e) => setAppearance(e.target.value)}
                  placeholder="例：黑框眼镜 + 灰色卫衣（仅双向赴约后可见）"
                  className="w-full rounded-2xl border border-white/10 bg-zinc-900/90 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  投喂给 Agent：最近在折腾什么 / 对什么上头 *
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={rawBio}
                  onChange={(e) => setRawBio(e.target.value)}
                  placeholder="随手写一两句：比如正在搓什么奇怪工具、最近听的歌、或者吐槽一个你觉得很尬的行业现象…"
                  className="w-full resize-none rounded-2xl border border-white/10 bg-zinc-900/90 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Link2 className="h-3.5 w-3.5" />
                  可选增强：GitHub / 博客 / 即刻 / 主页链接
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-amber-400/50 focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在提取你的信息指纹…
                  </>
                ) : (
                  <>
                    托管今晚 20:45 给我的 Agent
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </section>
        )}

        {/* STATE 2: Waiting / Agent Wandering */}
        {participant && !appointment && (
          <section className="mt-8 space-y-5">
            <div className="rounded-3xl border border-white/10 bg-zinc-900/70 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                  <UserCheck className="h-4 w-4" />
                  {participant.nickname} 的信息指纹已生成
                </span>
                <button
                  type="button"
                  onClick={handleResetLocal}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  重新填
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {participant.fingerprint.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-xs text-amber-200"
                  >
                    # {tag}
                  </span>
                ))}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                <span className="text-zinc-500">隐性执念：</span>
                {participant.fingerprint.hiddenHook}
              </p>
            </div>

            {/* Active Wandering Terminal */}
            <div className="rounded-3xl border border-amber-400/20 bg-black/60 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400 ring-1 ring-amber-400/30">
                <Radio className="h-6 w-6 animate-pulse-slow" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-white">
                你的 Agent 正在大厅游荡碰瓷…
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                当前共有 <span className="font-mono font-semibold text-amber-300">{waitingCount}</span>{" "}
                个信息源在池中等待共鸣。你可以先收起手机听 Demo，一旦 Agent 替你谈妥，这张页面会自动弹出「赴约卡」。
              </p>

              <div className="mt-5 rounded-xl border border-white/8 bg-zinc-950 p-3 text-left font-mono text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <Compass className="h-3.5 w-3.5 animate-spin" />
                  <span>agent.scan(venue=&quot;caohejing&quot;, filter=&quot;non_obvious&quot;)</span>
                </div>
                <div className="mt-1 text-zinc-500">
                  &gt; 已屏蔽平庸标签（AI / 编程 / 创业）… 等待大屏发车
                </div>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={matchingNow}
                onClick={handleTriggerMatchSelf}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs text-zinc-300 transition hover:border-amber-400/40 hover:text-amber-200 disabled:opacity-50"
              >
                {matchingNow ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Agent 正在后台火速交锋…
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5 text-amber-400" />
                    等不及了，让我的 Agent 立刻碰瓷一次
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* STATE 3: Appointment Card Delivered */}
        {participant && appointment && (
          <section className="mt-6 space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                你的 Agent 刚刚替你定好了一场见面
              </div>
              <button
                type="button"
                onClick={handleResetLocal}
                className="text-[11px] text-zinc-500 hover:text-zinc-300"
              >
                换个身份
              </button>
            </div>

            <AppointmentCard
              appointment={appointment}
              onRespond={handleRespond}
              submitting={responding}
            />
          </section>
        )}
      </div>

      <footer className="mt-10 pb-2 text-center font-mono text-[11px] text-zinc-600">
        From active swiping to passive encounter · 2026 Caohejing
      </footer>
    </main>
  );
}
