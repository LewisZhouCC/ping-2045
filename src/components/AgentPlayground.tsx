"use client";

import { useEffect, useState } from "react";
import type { VenueType, WorldEncounter, WorldUser } from "@/lib/world-types";
import {
  CatAvatar,
  deriveCatStyle,
  type SceneProp,
} from "@/components/CatAvatar";

interface AgentPlaygroundProps {
  cats: WorldUser[];
  venueType: VenueType;
  venueLabel?: string;
  myUserId?: string | null;
  activeEncounter?: WorldEncounter | null;
  revealedTurns?: number;
  compact?: boolean;
  onSelectCat?: (cat: WorldUser) => void;
}

interface Coord {
  x: number;
  y: number;
}

function deterministicCoord(id: string, salt: number, venueType: VenueType, idx: number): Coord {
  if (venueType === "sports") {
    const isLeftCourt = idx % 2 === 0;
    const baseSlots: Coord[] = isLeftCourt
      ? [
          { x: 25, y: 35 },
          { x: 34, y: 65 },
          { x: 18, y: 52 },
        ]
      : [
          { x: 75, y: 35 },
          { x: 66, y: 65 },
          { x: 82, y: 52 },
        ];
    const slot = baseSlots[Math.floor(idx / 2) % baseSlots.length];
    const jitterX = (((salt + idx) % 3) - 1) * 3.2;
    const jitterY = (((salt * 2 + idx) % 3) - 1) * 3.8;
    return {
      x: Math.max(14, Math.min(86, slot.x + jitterX)),
      y: Math.max(22, Math.min(78, slot.y + jitterY)),
    };
  }

  let h = 2166136261 + salt * 131;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u1 = ((h >>> 0) % 1000) / 1000;
  const u2 = ((((h >>> 11) ^ h) >>> 0) % 1000) / 1000;
  return {
    x: 16 + u1 * 68,
    y: 24 + u2 * 52,
  };
}

export function AgentPlayground({
  cats,
  venueType,
  venueLabel = "",
  myUserId = null,
  activeEncounter = null,
  revealedTurns = 0,
  compact = false,
  onSelectCat,
}: AgentPlaygroundProps) {
  const [tick, setTick] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (hoveredId) return;
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 3400);
    return () => clearInterval(timer);
  }, [hoveredId]);

  const activeAId = activeEncounter?.userA.id;
  const activeBId = activeEncounter?.userB.id;

  const latestTurn =
    activeEncounter && revealedTurns > 0
      ? activeEncounter.dialogue[Math.min(revealedTurns - 1, activeEncounter.dialogue.length - 1)]
      : null;

  const sceneProp: SceneProp =
    venueType === "hackathon"
      ? "laptop"
      : venueType === "sports"
      ? "racket"
      : venueType === "salon"
      ? "book"
      : "street_camera";

  const surfaceStyle =
    venueType === "sports"
      ? { backgroundColor: "#ecf7f1" }
      : venueType === "salon"
      ? { backgroundColor: "#faf5ee" }
      : venueType === "photo"
      ? { backgroundColor: "#f4f5f0" }
      : {
          backgroundColor: "#fcfcfd",
          backgroundImage: "radial-gradient(rgba(19, 21, 23, 0.06) 1px, transparent 1px)",
          backgroundSize: compact ? "18px 18px" : "24px 24px",
        };

  return (
    <div
      className={`relative w-full overflow-hidden ${
        compact
          ? "h-56 rounded-2xl ring-1 ring-black/[0.05]"
          : "h-[520px] rounded-3xl ring-1 ring-black/[0.06] shadow-[0_1px_3px_rgba(19,21,23,0.04),0_12px_32px_-16px_rgba(19,21,23,0.08)]"
      }`}
      style={surfaceStyle}
    >
      {/* THEMED ARCHITECTURAL BACKDROPS */}
      {venueType === "hackathon" && (
        <>
          <div className="pointer-events-none absolute left-[12%] top-[22%] h-12 w-[32%] rounded-2xl border border-black/[0.07] bg-amber-50/75" />
          <div className="pointer-events-none absolute bottom-[24%] right-[12%] h-12 w-[32%] rounded-2xl border border-black/[0.07] bg-amber-50/75" />
          {!compact && (
            <>
              <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-[#5f6368] ring-1 ring-black/[0.06]">
                Coding 协作长桌
              </div>
              <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-[#5f6368] ring-1 ring-black/[0.06]">
                Demo 演示区 · {venueLabel}
              </div>
            </>
          )}
        </>
      )}

      {venueType === "sports" && (
        <>
          <div
            className={`pointer-events-none absolute rounded-xl border-2 border-emerald-700/25 ${
              compact ? "inset-4" : "inset-8 rounded-2xl"
            }`}
          >
            <div className="absolute inset-x-0 inset-y-3 border-y border-emerald-700/18" />
            <div className="absolute inset-y-0 left-[38%] border-l border-emerald-700/18" />
            <div className="absolute inset-y-0 right-[38%] border-r border-emerald-700/18" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-emerald-900/40" />
          </div>
          {!compact && (
            <>
              <div className="pointer-events-none absolute left-5 top-4 rounded-full bg-white/90 px-3 py-1 text-xs text-emerald-900/75 ring-1 ring-emerald-900/10">
                左半场 · 双打区
              </div>
              <div className="pointer-events-none absolute right-5 top-4 rounded-full bg-white/90 px-3 py-1 text-xs text-emerald-900/75 ring-1 ring-emerald-900/10">
                右半场 · {venueLabel}
              </div>
            </>
          )}
        </>
      )}

      {venueType === "salon" && (
        <>
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[32px] border border-amber-900/12 bg-[#f2e8dc]/85 ${
              compact ? "h-20 w-40" : "h-36 w-64"
            }`}
          />
          {!compact && (
            <>
              <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-amber-900/70 ring-1 ring-amber-900/10">
                手冲咖啡吧
              </div>
              <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-amber-900/70 ring-1 ring-amber-900/10">
                非虚构书墙 · {venueLabel}
              </div>
            </>
          )}
        </>
      )}

      {venueType === "photo" && (
        <>
          {/* Minimalist street crosswalk & dappled tree canopy circles */}
          <div className="pointer-events-none absolute inset-x-10 top-1/2 flex -translate-y-1/2 justify-center gap-3 opacity-35">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 w-4 rounded-xs bg-white" />
            ))}
          </div>
          <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-lime-700/10" />
          <div className="pointer-events-none absolute -bottom-8 left-8 h-28 w-28 rounded-full bg-lime-700/10" />
          {!compact && (
            <>
              <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-stone-600 ring-1 ring-black/[0.06]">
                梧桐树影街角
              </div>
              <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-white/85 px-3 py-1 text-xs text-stone-600 ring-1 ring-black/[0.06]">
                {venueLabel}
              </div>
            </>
          )}
        </>
      )}

      {/* Spotlight Rug when two cats are chatting in full playground */}
      {!compact && activeEncounter && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-52 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-100/75 ring-1 ring-amber-300/60" />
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

      {/* Cats inside the room */}
      {cats.map((cat, idx) => {
        const isA = !compact && cat.id === activeAId;
        const isB = !compact && cat.id === activeBId;
        const isSpotlight = isA || isB;
        const isMe = Boolean(myUserId && cat.id === myUserId);
        const isHovered = !compact && hoveredId === cat.id;

        let pos: Coord;
        if (isA) pos = { x: 34, y: 55 };
        else if (isB) pos = { x: 66, y: 55 };
        else pos = deterministicCoord(cat.id, tick, venueType, idx);

        const traits = cat.fingerprint.tags.join(" ");
        const catStyle = deriveCatStyle(cat.nickname, traits, cat.catConfig);

        const isSpeakingNow =
          latestTurn &&
          ((isA && latestTurn.speakerId === activeAId) ||
            (isB && latestTurn.speakerId === activeBId));

        return (
          <div
            key={cat.id}
            onMouseEnter={compact ? undefined : () => setHoveredId(cat.id)}
            onMouseLeave={compact ? undefined : () => setHoveredId(null)}
            onClick={
              compact
                ? undefined
                : (e) => {
                    e.stopPropagation();
                    onSelectCat?.(cat);
                  }
            }
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: "translate(-50%, -50%)",
              transition:
                "left 1400ms cubic-bezier(0.22, 1, 0.36, 1), top 1400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease",
            }}
            className={`absolute flex flex-col items-center ${
              compact ? "pointer-events-none" : "cursor-pointer"
            } ${
              isHovered
                ? "z-30"
                : isSpotlight || isMe
                ? "z-20"
                : !compact && activeEncounter
                ? "z-10 opacity-45 hover:opacity-100"
                : "z-10 opacity-100"
            }`}
          >
            {/* Hover Quick Card in Full Mode */}
            {isHovered && (
              <div className="mb-2 w-60 rounded-2xl bg-white p-3.5 text-left shadow-[0_12px_36px_-8px_rgba(19,21,23,0.2)] ring-1 ring-black/[0.08]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#131517]">
                    {!cat.isSeed && (
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    )}
                    {cat.nickname}
                    {isMe ? "（我）" : ""}
                  </span>
                  <span className="text-[11px] text-[#8c9196]">
                    {!cat.isSeed ? "真人玩家" : catStyle.coatName}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5f6368]">
                  {cat.fingerprint.tags.join(" · ")}
                </p>
                <div className="mt-2 text-[11px] font-medium text-amber-700">
                  {isMe ? "点击装扮我的猫猫 / 管理信息源 →" : "点击看 TA 去了哪几个房间 / 搭话 →"}
                </div>
              </div>
            )}

            {/* Speech Bubble */}
            {!compact && !isHovered && isSpeakingNow && latestTurn && (
              <div className="mb-2.5 w-60 rounded-2xl bg-white px-4 py-2.5 text-xs leading-relaxed text-[#131517] shadow-[0_8px_28px_-6px_rgba(19,21,23,0.16)] ring-1 ring-black/[0.06]">
                {latestTurn.text}
              </div>
            )}

            <div
              className={`rounded-full transition-transform duration-200 ${
                isHovered ? "scale-120" : isSpotlight ? "scale-115" : "scale-100"
              }`}
            >
              <CatAvatar
                seed={cat.nickname}
                traits={traits}
                size={compact ? 40 : isSpotlight ? 64 : 52}
                walking={!isSpotlight && !hoveredId}
                sceneProp={isSpotlight ? "none" : sceneProp}
                override={cat.catConfig}
              />
            </div>

            {/* Nameplate */}
            <div
              className={`mt-0.5 inline-flex items-center gap-1 rounded-full font-medium shadow-xs ring-1 ${
                compact ? "px-2 py-0 text-[10px]" : "px-2.5 py-0.5 text-xs"
              } ${
                isMe
                  ? "bg-[#131517] text-white ring-[#131517]"
                  : "bg-white/95 text-[#131517] ring-black/[0.06]"
              }`}
            >
              {!cat.isSeed && !isMe && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              )}
              <span>{cat.nickname}</span>
              {isMe && <span className="text-amber-300">· 我</span>}
            </div>
          </div>
        );
      })}

      {/* Bottom status bar in full room mode */}
      {!compact && (
        <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between text-xs text-[#8c9196]">
          <span>
            {hoveredId
              ? "已暂停移动 · 点击猫猫查看档案或直接搭话"
              : "鼠标移到任意猫猫上自动暂停，点击可查看 TA 去了哪些房间"}
          </span>
          <span>{cats.length} 只猫猫在房间内</span>
        </div>
      )}
    </div>
  );
}
