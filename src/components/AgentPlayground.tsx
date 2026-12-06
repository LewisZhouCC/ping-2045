"use client";

import { useEffect, useState } from "react";
import type { Appointment, Participant } from "@/lib/types";
import { CatAvatar, deriveCatStyle } from "@/components/CatAvatar";

interface AgentPlaygroundProps {
  participants: Participant[];
  activeAppt: Appointment | null;
  revealedTurns: number;
  venueLabel?: string;
  myUserId?: string | null;
}

interface Coord {
  x: number;
  y: number;
}

function deterministicCoord(id: string, salt = 0): Coord {
  let h = 2166136261 + salt * 131;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u1 = ((h >>> 0) % 1000) / 1000;
  const u2 = (((h >>> 11) ^ h) >>> 0) % 1000 / 1000;
  return {
    x: 12 + u1 * 76,
    y: 18 + u2 * 64,
  };
}

export function AgentPlayground({
  participants,
  activeAppt,
  revealedTurns,
  venueLabel = "漕河泾 AI Hacker House",
  myUserId = null,
}: AgentPlaygroundProps) {
  const [tick, setTick] = useState(0);

  // Gentle wandering tick every 3.4s
  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const activeAId = activeAppt?.userAId;
  const activeBId = activeAppt?.userBId;

  const latestTurn =
    activeAppt && revealedTurns > 0
      ? activeAppt.dialogue[Math.min(revealedTurns - 1, activeAppt.dialogue.length - 1)]
      : null;

  return (
    <div
      className="relative h-[500px] w-full overflow-hidden rounded-3xl bg-[#fcfcfd] ring-1 ring-black/[0.06] shadow-[0_1px_3px_rgba(19,21,23,0.04),0_12px_32px_-16px_rgba(19,21,23,0.08)]"
      style={{
        backgroundImage: "radial-gradient(rgba(19, 21, 23, 0.07) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Minimalist Architectural Floor Zones */}
      <div className="pointer-events-none absolute left-5 top-5 rounded-2xl border border-dashed border-black/[0.08] bg-white/75 px-3.5 py-2 text-xs text-[#8c9196]">
        窗边咖啡吧台
      </div>
      <div className="pointer-events-none absolute right-5 top-5 rounded-2xl border border-dashed border-black/[0.08] bg-white/75 px-3.5 py-2 text-xs text-[#8c9196]">
        {venueLabel}
      </div>
      <div className="pointer-events-none absolute bottom-5 left-5 rounded-2xl border border-dashed border-black/[0.08] bg-white/75 px-3.5 py-2 text-xs text-[#8c9196]">
        角落懒人沙发
      </div>

      {/* Central Warm Rug where two matched cats meet */}
      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 h-52 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700 ${
          activeAppt
            ? "bg-amber-100/75 ring-1 ring-amber-300/60"
            : "bg-black/[0.02] ring-1 ring-black/[0.04]"
        }`}
      />

      {/* Soft SVG connection arc between the two chatting cats */}
      {activeAppt && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M 35 54 Q 50 44 65 54"
            fill="none"
            stroke="#d97706"
            strokeWidth="0.45"
            strokeDasharray="1.8 1.4"
            opacity="0.7"
          />
        </svg>
      )}

      {/* Cat Agents roaming or colliding */}
      {participants.map((p) => {
        const isA = p.id === activeAId;
        const isB = p.id === activeBId;
        const isSpotlight = isA || isB;

        let pos: Coord;
        if (isA) {
          pos = { x: 34, y: 55 };
        } else if (isB) {
          pos = { x: 66, y: 55 };
        } else {
          pos = deterministicCoord(p.id, tick);
        }

        const catStyle = deriveCatStyle(
          p.nickname,
          `${p.appearance} ${p.fingerprint.tags.join(" ")}`
        );
        const isSpeakingNow =
          latestTurn &&
          ((isA && latestTurn.speakerId === activeAId) ||
            (isB && latestTurn.speakerId === activeBId));

        return (
          <div
            key={p.id}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: "translate(-50%, -50%)",
              transition: "left 1400ms cubic-bezier(0.22, 1, 0.36, 1), top 1400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease",
            }}
            className={`absolute flex flex-col items-center ${
              isSpotlight ? "z-20" : activeAppt ? "z-10 opacity-45" : "z-10 opacity-100"
            }`}
          >
            {/* Floating Speech Bubble over active cat */}
            {isSpeakingNow && latestTurn && (
              <div className="mb-2.5 w-60 rounded-2xl bg-white px-4 py-2.5 text-xs leading-relaxed text-[#131517] shadow-[0_8px_28px_-6px_rgba(19,21,23,0.16)] ring-1 ring-black/[0.06]">
                {latestTurn.text}
              </div>
            )}

            {/* Bespoke SVG Cat */}
            <div
              className={`rounded-full p-1 transition-transform duration-300 ${
                isSpotlight ? "scale-115" : "scale-100"
              }`}
            >
              <CatAvatar
                seed={p.nickname}
                traits={`${p.appearance} ${p.fingerprint.tags.join(" ")}`}
                size={isSpotlight ? 64 : 50}
                walking={!isSpotlight}
              />
            </div>

            {/* Minimal Nameplate */}
            <div
              className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium shadow-xs ring-1 ${
                p.id === myUserId
                  ? "bg-[#131517] text-white ring-[#131517]"
                  : "bg-white/95 text-[#131517] ring-black/[0.06]"
              }`}
            >
              {p.nickname}
              {p.id === myUserId ? (
                <span className="ml-1 text-amber-300">· 我的猫猫</span>
              ) : !p.isSeed ? (
                <span className="ml-1 text-amber-600">· 真人</span>
              ) : null}
            </div>

            {isSpotlight && (
              <div className="mt-0.5 text-[11px] text-[#8c9196]">
                {catStyle.coatName} · {catStyle.accessoryLabel}
              </div>
            )}
          </div>
        );
      })}

      {/* Bottom Subtle Status Bar */}
      <div className="pointer-events-none absolute inset-x-5 bottom-5 flex items-center justify-end text-xs text-[#8c9196]">
        <span>当前场地共有 {participants.length} 只 Personal Agent 猫猫在场</span>
      </div>
    </div>
  );
}
