"use client";

import { useEffect, useState } from "react";
import type { Appointment, Participant } from "@/lib/types";
import {
  CatAvatar,
  deriveCatStyle,
  type CatAccessory,
  type SceneProp,
} from "@/components/CatAvatar";

export type VenueType = "hackathon" | "sports" | "salon";

interface AgentPlaygroundProps {
  participants: Participant[];
  activeAppt: Appointment | null;
  revealedTurns: number;
  venueLabel?: string;
  venueType?: VenueType;
  myUserId?: string | null;
  myCatOverride?: { coatIndex?: number; accessory?: CatAccessory };
  onSelectCat?: (participant: Participant) => void;
}

interface Coord {
  x: number;
  y: number;
}

function deterministicCoord(id: string, salt: number, venueType: VenueType, idx: number): Coord {
  // For badminton court, place cats naturally on left and right sides of the net!
  if (venueType === "sports") {
    const isLeftCourt = idx % 2 === 0;
    const baseSlots: Coord[] = isLeftCourt
      ? [
          { x: 24, y: 34 },
          { x: 34, y: 66 },
          { x: 18, y: 54 },
        ]
      : [
          { x: 76, y: 34 },
          { x: 66, y: 66 },
          { x: 82, y: 54 },
        ];
    const slot = baseSlots[Math.floor(idx / 2) % baseSlots.length];
    const jitterX = ((salt + idx) % 3 - 1) * 3.5;
    const jitterY = ((salt * 2 + idx) % 3 - 1) * 4;
    return {
      x: Math.max(12, Math.min(88, slot.x + jitterX)),
      y: Math.max(20, Math.min(80, slot.y + jitterY)),
    };
  }

  let h = 2166136261 + salt * 131;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u1 = ((h >>> 0) % 1000) / 1000;
  const u2 = (((h >>> 11) ^ h) >>> 0) % 1000 / 1000;
  return {
    x: 15 + u1 * 70,
    y: 22 + u2 * 56,
  };
}

export function AgentPlayground({
  participants,
  activeAppt,
  revealedTurns,
  venueLabel = "漕河泾 AI Hacker House",
  venueType = "hackathon",
  myUserId = null,
  myCatOverride,
  onSelectCat,
}: AgentPlaygroundProps) {
  const [tick, setTick] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Pause all cat movement immediately whenever user hovers any cat so clicking is effortless
  useEffect(() => {
    if (hoveredId) return;
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 3400);
    return () => clearInterval(timer);
  }, [hoveredId]);

  const activeAId = activeAppt?.userAId;
  const activeBId = activeAppt?.userBId;

  const latestTurn =
    activeAppt && revealedTurns > 0
      ? activeAppt.dialogue[Math.min(revealedTurns - 1, activeAppt.dialogue.length - 1)]
      : null;

  const sceneProp: SceneProp =
    venueType === "hackathon"
      ? "laptop"
      : venueType === "sports"
      ? "racket"
      : "book";

  const surfaceStyle =
    venueType === "sports"
      ? { backgroundColor: "#edf7f2" }
      : venueType === "salon"
      ? { backgroundColor: "#faf6f0" }
      : {
          backgroundColor: "#fcfcfd",
          backgroundImage: "radial-gradient(rgba(19, 21, 23, 0.065) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        };

  return (
    <div
      className="relative h-[520px] w-full overflow-hidden rounded-3xl ring-1 ring-black/[0.06] shadow-[0_1px_3px_rgba(19,21,23,0.04),0_12px_32px_-16px_rgba(19,21,23,0.08)]"
      style={surfaceStyle}
    >
      {/* THEMED VENUE FLOORPLAN BACKDROPS */}
      {venueType === "hackathon" && (
        <>
          {/* Long collaborative coding desks */}
          <div className="pointer-events-none absolute left-[12%] top-[22%] h-14 w-[32%] rounded-2xl border border-black/[0.07] bg-amber-50/70" />
          <div className="pointer-events-none absolute right-[12%] bottom-[22%] h-14 w-[32%] rounded-2xl border border-black/[0.07] bg-amber-50/70" />
          <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-[#5f6368] ring-1 ring-black/[0.06]">
            Coding 协作长桌
          </div>
          <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-[#5f6368] ring-1 ring-black/[0.06]">
            Demo 演示区 · {venueLabel}
          </div>
          <div className="pointer-events-none absolute bottom-12 left-5 rounded-full bg-white/85 px-3 py-1 text-xs text-[#5f6368] ring-1 ring-black/[0.06]">
            手冲续命吧台
          </div>
        </>
      )}

      {venueType === "sports" && (
        <>
          {/* Crisp minimalist badminton court lines */}
          <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-emerald-700/25">
            {/* Inner doubles sideline */}
            <div className="absolute inset-x-0 inset-y-4 border-y border-emerald-700/20" />
            {/* Short service lines */}
            <div className="absolute inset-y-0 left-[38%] border-l border-emerald-700/20" />
            <div className="absolute inset-y-0 right-[38%] border-r border-emerald-700/20" />
            {/* Center service lines */}
            <div className="absolute left-0 top-1/2 w-[38%] border-t border-emerald-700/20" />
            <div className="absolute right-0 top-1/2 w-[38%] border-t border-emerald-700/20" />
            {/* Center Net */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-emerald-900/45" />
          </div>
          <div className="pointer-events-none absolute left-5 top-4 rounded-full bg-white/90 px-3 py-1 text-xs text-emerald-900/75 ring-1 ring-emerald-900/10">
            左半场 · 4 号球场
          </div>
          <div className="pointer-events-none absolute right-5 top-4 rounded-full bg-white/90 px-3 py-1 text-xs text-emerald-900/75 ring-1 ring-emerald-900/10">
            右半场 · {venueLabel}
          </div>
        </>
      )}

      {venueType === "salon" && (
        <>
          {/* Warm independent cafe wooden tables & bookshelf */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-36 w-64 -translate-x-1/2 -translate-y-1/2 rounded-[36px] border border-amber-900/12 bg-[#f3eadf]/80" />
          <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-amber-900/70 ring-1 ring-amber-900/10">
            手冲咖啡吧
          </div>
          <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-amber-900/70 ring-1 ring-amber-900/10">
            非虚构书墙 · {venueLabel}
          </div>
          <div className="pointer-events-none absolute bottom-12 left-5 rounded-full bg-white/85 px-3 py-1 text-xs text-amber-900/70 ring-1 ring-amber-900/10">
            靠窗慢读长桌
          </div>
        </>
      )}

      {/* Central Warm Highlight Rug when two cats are chatting */}
      {activeAppt && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-52 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-100/75 ring-1 ring-amber-300/60 transition-all duration-500" />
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
        </>
      )}

      {/* Cat Agents */}
      {participants.map((p, idx) => {
        const isA = p.id === activeAId;
        const isB = p.id === activeBId;
        const isSpotlight = isA || isB;
        const isMe = p.id === myUserId;
        const isHovered = hoveredId === p.id;

        let pos: Coord;
        if (isA) {
          pos = { x: 34, y: 55 };
        } else if (isB) {
          pos = { x: 66, y: 55 };
        } else {
          pos = deterministicCoord(p.id, tick, venueType, idx);
        }

        const catStyle = deriveCatStyle(
          p.nickname,
          `${p.appearance} ${p.fingerprint.tags.join(" ")}`,
          isMe ? myCatOverride : undefined
        );

        const isSpeakingNow =
          latestTurn &&
          ((isA && latestTurn.speakerId === activeAId) ||
            (isB && latestTurn.speakerId === activeBId));

        return (
          <div
            key={p.id}
            onMouseEnter={() => setHoveredId(p.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => onSelectCat?.(p)}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: "translate(-50%, -50%)",
              transition:
                "left 1400ms cubic-bezier(0.22, 1, 0.36, 1), top 1400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease",
            }}
            className={`group absolute flex cursor-pointer flex-col items-center ${
              isHovered
                ? "z-30"
                : isSpotlight
                ? "z-20"
                : activeAppt
                ? "z-10 opacity-45 hover:opacity-100"
                : "z-10 opacity-100"
            }`}
          >
            {/* Hover Quick Profile Popover (Freezes entire playground for easy click) */}
            {isHovered && (
              <div className="mb-2 w-60 rounded-2xl bg-white p-3.5 text-left shadow-[0_12px_36px_-8px_rgba(19,21,23,0.2)] ring-1 ring-black/[0.08]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#131517]">
                    {p.nickname}
                    {isMe ? "（我的猫猫）" : ""}
                  </span>
                  <span className="text-[11px] text-[#8c9196]">{catStyle.coatName}</span>
                </div>
                <p className="mt-1 text-xs text-[#5f6368]">
                  {p.fingerprint.tags.join(" · ")}
                </p>
                <div className="mt-2 text-[11px] font-medium text-amber-700">
                  点击查看主页、信息源与 TA 的日程 →
                </div>
              </div>
            )}

            {/* Speech Bubble when actively chatting */}
            {!isHovered && isSpeakingNow && latestTurn && (
              <div className="mb-2.5 w-60 rounded-2xl bg-white px-4 py-2.5 text-xs leading-relaxed text-[#131517] shadow-[0_8px_28px_-6px_rgba(19,21,23,0.16)] ring-1 ring-black/[0.06]">
                {latestTurn.text}
              </div>
            )}

            {/* Bespoke SVG Cat with scene-specific prop (laptop / badminton racket / book) */}
            <div
              className={`rounded-full p-1 transition-transform duration-200 ${
                isHovered ? "scale-120" : isSpotlight ? "scale-115" : "scale-100"
              }`}
            >
              <CatAvatar
                seed={p.nickname}
                traits={`${p.appearance} ${p.fingerprint.tags.join(" ")}`}
                size={isSpotlight ? 64 : 52}
                walking={!isSpotlight && !hoveredId}
                sceneProp={isSpotlight ? "none" : sceneProp}
                override={isMe ? myCatOverride : undefined}
              />
            </div>

            {/* Minimal Nameplate */}
            <div
              className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium shadow-xs ring-1 ${
                isMe
                  ? "bg-[#131517] text-white ring-[#131517]"
                  : "bg-white/95 text-[#131517] ring-black/[0.06]"
              }`}
            >
              {p.nickname}
              {isMe ? (
                <span className="ml-1 text-amber-300">· 我的猫猫</span>
              ) : !p.isSeed ? (
                <span className="ml-1 text-amber-600">· 真人</span>
              ) : null}
            </div>
          </div>
        );
      })}

      {/* Bottom Interactive Hint */}
      <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between text-xs text-[#8c9196]">
        <span>
          {hoveredId ? "已暂停移动 · 点击猫猫查看档案与日程" : "鼠标移到任意猫猫上可暂停查看档案"}
        </span>
        <span>{participants.length} 只猫猫在场</span>
      </div>
    </div>
  );
}
