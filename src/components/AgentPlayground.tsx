"use client";

import { useEffect, useRef, useState } from "react";
import type { Appointment, Participant } from "@/lib/types";

interface AgentNode {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  vx: number;
  vy: number;
}

interface AgentPlaygroundProps {
  participants: Participant[];
  activeAppt: Appointment | null;
  revealedTurns: number;
  cardRevealed: boolean;
}

function hashSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function AgentPlayground({
  participants,
  activeAppt,
  revealedTurns,
  cardRevealed,
}: AgentPlaygroundProps) {
  const nodesRef = useRef<Map<string, AgentNode>>(new Map());
  const [, setTick] = useState(0);

  // Sync participant list into persistent spatial nodes
  useEffect(() => {
    const map = nodesRef.current;
    const activeIds = new Set(participants.map((p) => p.id));

    for (const key of map.keys()) {
      if (!activeIds.has(key)) map.delete(key);
    }

    participants.forEach((p) => {
      if (!map.has(p.id)) {
        const seed = hashSeed(p.id);
        const angle = (seed % 360) * (Math.PI / 180);
        const speed = 0.045 + ((seed % 7) * 0.008);
        map.set(p.id, {
          id: p.id,
          x: 16 + (seed % 68),
          y: 22 + ((seed >> 4) % 58),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
        });
      }
    });
  }, [participants]);

  // Smooth physics loop respecting prefers-reduced-motion
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastRender = 0;

    const step = (now: number) => {
      const map = nodesRef.current;
      const focusA = activeAppt?.userAId;
      const focusB = activeAppt?.userBId;

      for (const node of map.values()) {
        if (focusA && node.id === focusA) {
          // Glide Agent A to left-center spotlight
          node.x += (33 - node.x) * (prefersReduced ? 1 : 0.08);
          node.y += (56 - node.y) * (prefersReduced ? 1 : 0.08);
        } else if (focusB && node.id === focusB) {
          // Glide Agent B to right-center spotlight
          node.x += (67 - node.x) * (prefersReduced ? 1 : 0.08);
          node.y += (56 - node.y) * (prefersReduced ? 1 : 0.08);
        } else {
          if (!prefersReduced) {
            node.x += node.vx;
            node.y += node.vy;

            // Gently yield the center stage when a match is happening
            if (focusA && focusB) {
              const dx = node.x - 50;
              const dy = node.y - 54;
              const dist = Math.hypot(dx, dy);
              if (dist < 26 && dist > 0.1) {
                node.x += (dx / dist) * 0.35;
                node.y += (dy / dist) * 0.35;
              }
            }

            if (node.x < 10) {
              node.x = 10;
              node.vx = Math.abs(node.vx);
            } else if (node.x > 90) {
              node.x = 90;
              node.vx = -Math.abs(node.vx);
            }
            if (node.y < 16) {
              node.y = 16;
              node.vy = Math.abs(node.vy);
            } else if (node.y > 86) {
              node.y = 86;
              node.vy = -Math.abs(node.vy);
            }
          }
        }
      }

      // Throttle React re-render to ~30fps for silky smooth CPU usage
      if (now - lastRender > 32) {
        lastRender = now;
        setTick((t) => (t + 1) % 10000);
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeAppt]);

  const nodeA = activeAppt ? nodesRef.current.get(activeAppt.userAId) : undefined;
  const nodeB = activeAppt ? nodesRef.current.get(activeAppt.userBId) : undefined;

  const currentTurn =
    activeAppt && revealedTurns > 0
      ? activeAppt.dialogue[Math.min(revealedTurns - 1, activeAppt.dialogue.length - 1)]
      : null;

  const isMutualConfirmed =
    activeAppt && activeAppt.statusA === "accepted" && activeAppt.statusB === "accepted";

  return (
    <div className="relative h-[540px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0c1017]">
      {/* Architectural floorplan grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Subtle architectural venue zones */}
      <div className="pointer-events-none absolute left-5 top-4 text-xs font-medium text-slate-400">
        漕河泾 AI Hacker House · 虚拟相遇大厅
      </div>
      <div className="pointer-events-none absolute bottom-4 left-5 text-xs text-slate-500">
        门口咖啡吧台（20:45 接头区）
      </div>
      <div className="pointer-events-none absolute bottom-4 right-5 text-xs text-slate-500">
        当前透镜：黑客松（仅展示非敏感切片）
      </div>

      {/* Center encounter spotlight ring when active */}
      {activeAppt && (
        <div
          className="pointer-events-none absolute left-1/2 top-[56%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-400/20 bg-amber-400/[0.04]"
          style={{
            boxShadow: "0 0 80px rgba(245, 158, 11, 0.12)",
          }}
        />
      )}

      {/* Connection line between colliding Agents */}
      {activeAppt && nodeA && nodeB && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          <line
            x1={`${nodeA.x}%`}
            y1={`${nodeA.y}%`}
            x2={`${nodeB.x}%`}
            y2={`${nodeB.y}%`}
            stroke={isMutualConfirmed ? "#10b981" : "#f59e0b"}
            strokeWidth={cardRevealed ? 2.5 : 1.75}
            strokeDasharray={cardRevealed ? undefined : "6 6"}
            opacity={0.9}
          />
        </svg>
      )}

      {/* Live Dialogue Bubble Floating Above Speaking Agent */}
      {activeAppt && currentTurn && (
        <div
          className="pointer-events-none absolute left-1/2 top-14 z-20 w-[86%] max-w-lg -translate-x-1/2 rounded-2xl border border-amber-400/35 bg-[#0f141e]/95 px-5 py-4 shadow-2xl"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-300">{currentTurn.speaker}</span>
            <span className="tabular-nums text-slate-400">
              对话 {Math.min(revealedTurns, activeAppt.dialogue.length)} / {activeAppt.dialogue.length}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-100">{currentTurn.text}</p>
        </div>
      )}

      {/* Agent Avatars */}
      {participants.map((p) => {
        const pos = nodesRef.current.get(p.id);
        if (!pos) return null;

        const isFocus =
          activeAppt && (p.id === activeAppt.userAId || p.id === activeAppt.userBId);
        const isSpeaking = currentTurn?.speakerId === p.id;
        const isConfirmed = p.status === "confirmed";
        const isMatched = p.status === "matched";

        return (
          <div
            key={p.id}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: `translate(-50%, -50%) scale(${isFocus ? 1.15 : 1})`,
              zIndex: isFocus ? 15 : 5,
            }}
            className="absolute flex flex-col items-center transition-transform duration-200 ease-out"
          >
            {/* Agent Body */}
            <div
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-semibold shadow-lg transition-colors duration-200 ${
                isConfirmed
                  ? "border-emerald-400 bg-emerald-950/90 text-emerald-200"
                  : isFocus
                  ? "border-amber-400 bg-amber-950/90 text-amber-200"
                  : !p.isSeed
                  ? "border-amber-400/75 bg-[#181f2c] text-white"
                  : isMatched
                  ? "border-slate-500 bg-slate-900/80 text-slate-400"
                  : "border-slate-600/80 bg-[#141a24] text-slate-200"
              }`}
            >
              {isSpeaking && (
                <span className="pointer-events-none absolute -inset-1.5 rounded-full border border-amber-400/60" />
              )}
              <span>{p.nickname.slice(0, 2)}</span>
            </div>

            {/* Name & primary fingerprint tag */}
            <div className="mt-1.5 text-center">
              <div
                className={`whitespace-nowrap text-xs font-medium ${
                  isFocus || !p.isSeed ? "text-white" : "text-slate-300"
                }`}
              >
                {p.nickname}
                {!p.isSeed && <span className="ml-1 text-amber-400">· 真人</span>}
              </div>
              {p.fingerprint.tags[0] && (
                <div className="max-w-[120px] truncate text-[11px] text-slate-400">
                  {p.fingerprint.tags[0]}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
