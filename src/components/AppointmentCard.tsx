"use client";

import { useState } from "react";
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  KeyRound,
  MapPin,
  MessageSquareQuote,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type { PublicAppointmentView } from "@/lib/types";
import { downloadAppointmentIcs } from "@/lib/ics";

interface AppointmentCardProps {
  appointment: PublicAppointmentView;
  onRespond: (decision: "accepted" | "declined") => Promise<void>;
  submitting?: boolean;
}

export function AppointmentCard({
  appointment,
  onRespond,
  submitting = false,
}: AppointmentCardProps) {
  const [showDialogue, setShowDialogue] = useState(false);

  const handleAddCalendar = () => {
    downloadAppointmentIcs({
      peerNickname: appointment.peerNickname,
      meetingSpot: appointment.meetingSpot,
      resonanceReason: appointment.resonanceReason,
      icebreaker: appointment.icebreaker,
      secretCode: appointment.secretCode || "散场后见",
      peerAppearance: appointment.peerAppearance || "现场碰面",
    });
  };

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black shadow-[0_24px_80px_-20px_rgba(245,158,11,0.22)]">
      {/* Top accent glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />

      {/* Upper Ticket Section */}
      <div className="p-6 pb-5">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-amber-400/90">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            PASSIVE ENCOUNTER PASS
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px]">
            {appointment.isMutualConfirmed ? "已双向成约" : "待确认赴约"}
          </span>
        </div>

        {/* Deterministic Time & Spot */}
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <div>
            <div className="text-xs text-zinc-400">确定赴约时间</div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-2xl font-semibold tracking-tight text-white">
              <Clock className="h-5 w-5 text-amber-400" />
              {appointment.meetingTime}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-zinc-400">偶遇对象</div>
            <div className="mt-0.5 text-xl font-semibold text-amber-300">
              {appointment.peerNickname}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-zinc-300">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          <span>{appointment.meetingSpot}</span>
        </div>

        {/* Peer Fingerprint Tags */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {appointment.peerTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300"
            >
              # {tag}
            </span>
          ))}
        </div>

        {/* Hidden Resonance Reason */}
        <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
          <div className="text-[11px] font-medium tracking-wider text-amber-300/90">
            为什么你们的 Agent 决定让你们见一面
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-100">
            {appointment.resonanceReason}
          </p>
        </div>

        {/* Icebreaker */}
        <div className="mt-3 rounded-2xl border border-white/8 bg-white/[0.025] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <MessageSquareQuote className="h-3.5 w-3.5 text-amber-400/80" />
            帮你起好头的破冰第一句
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-200">
            {appointment.icebreaker}
          </p>
        </div>

        {/* Collapsible Backstage Agent Dialogue */}
        <button
          type="button"
          onClick={() => setShowDialogue((v) => !v)}
          className="mt-3 flex w-full items-center justify-between rounded-xl border border-white/8 bg-zinc-900/70 px-3.5 py-2.5 text-xs text-zinc-400 transition hover:border-white/15 hover:text-zinc-200"
        >
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Terminal className="h-3.5 w-3.5 text-amber-400/80" />
            偷看刚才两个 Agent 在后台聊了什么（{appointment.dialogue.length} 句）
          </span>
          {showDialogue ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showDialogue && (
          <div className="mt-2 space-y-2 rounded-xl border border-white/8 bg-black/50 p-3 font-mono text-xs">
            {appointment.dialogue.map((turn, idx) => (
              <div key={idx} className="leading-relaxed">
                <span className={idx % 2 === 0 ? "text-amber-400" : "text-emerald-400"}>
                  [{turn.speaker}]
                </span>{" "}
                <span className="text-zinc-300">{turn.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ticket Perforation Divider */}
      <div className="relative flex items-center">
        <div className="-ml-3 h-6 w-6 rounded-full border border-amber-400/20 bg-[#0a0c10]" />
        <div className="mx-1 flex-1 border-t border-dashed border-white/15" />
        <div className="-mr-3 h-6 w-6 rounded-full border border-amber-400/20 bg-[#0a0c10]" />
      </div>

      {/* Lower Action / Secret Code Section */}
      <div className="p-6 pt-5">
        {appointment.isMutualConfirmed ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
              <div className="flex items-center justify-between text-xs text-emerald-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <KeyRound className="h-3.5 w-3.5" />
                  已双向赴约 · 接头暗号已解锁
                </span>
                <span className="font-mono text-[10px] uppercase">UNLOCKED</span>
              </div>
              <div className="mt-2 font-mono text-xl font-bold tracking-wider text-white">
                「{appointment.secretCode}」
              </div>
              {appointment.peerAppearance && (
                <div className="mt-2.5 flex items-start gap-1.5 border-t border-emerald-400/20 pt-2.5 text-xs text-emerald-100/90">
                  <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>
                    <strong className="font-medium text-emerald-200">现场认人线索：</strong>
                    {appointment.peerAppearance}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddCalendar}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 active:scale-[0.99]"
            >
              <CalendarPlus className="h-4 w-4" />
              一键写入手机日历 (.ics)
            </button>
          </div>
        ) : appointment.myDecision === "accepted" ? (
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-300">
              <Check className="h-4 w-4" />
              你已接受赴约，已为你锁座
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              等待 {appointment.peerNickname} 点击「我赴约」后，自动解锁对方的现场穿着线索与接头暗号…
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespond("declined")}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              这次算了
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onRespond("accepted")}
              className="col-span-3 flex items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              我赴约
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
