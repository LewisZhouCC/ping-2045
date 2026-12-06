"use client";

import Link from "next/link";
import { Calendar, ExternalLink, Sparkles, X } from "lucide-react";
import type { Participant } from "@/lib/types";
import {
  CAT_ACCESSORIES,
  CAT_COATS,
  CatAvatar,
  deriveCatStyle,
  type CatAccessory,
} from "@/components/CatAvatar";

export interface PublicScheduleItem {
  title: string;
  time: string;
  venue: string;
  slug: string;
}

// Derive realistic multi-event schedules per participant so users can see overlapping events with other cats
export function getParticipantSchedule(p: Participant): PublicScheduleItem[] {
  const base: PublicScheduleItem[] = [
    {
      title: "Ship it Sunday · 漕河泾压轴场",
      time: "今天 12:00",
      venue: "漕河泾 AI Hacker House",
      slug: "ship-it-sunday",
    },
  ];
  const text = `${p.nickname} ${p.rawBio} ${p.fingerprint.tags.join(" ")}`.toLowerCase();
  if (/羽毛球|运动|go|阿凯|大白|kira|lewis/.test(text)) {
    base.push({
      title: "漕河泾羽毛球中级双打局",
      time: "周四 20:00",
      venue: "漕河泾体育中心 4 号场",
      slug: "caohejing-badminton",
    });
  }
  if (/咖啡|读书|设计|momo|sylvia|北辰|手冲/.test(text)) {
    base.push({
      title: "独立咖啡馆 · 非虚构共读夜",
      time: "周五 19:30",
      venue: "徐汇襄阳南路 · 默白咖啡",
      slug: "xuhui-coffee-salon",
    });
  }
  return base;
}

interface CatProfileDrawerProps {
  participant: Participant | null;
  isMe: boolean;
  myCatOverride: { coatIndex?: number; accessory?: CatAccessory };
  onUpdateMyCat: (next: { coatIndex?: number; accessory?: CatAccessory }) => void;
  onClose: () => void;
  onSwitchEvent?: (slug: string) => void;
  onChatWithPeer?: () => void;
}

export function CatProfileDrawer({
  participant,
  isMe,
  myCatOverride,
  onUpdateMyCat,
  onClose,
  onSwitchEvent,
  onChatWithPeer,
}: CatProfileDrawerProps) {
  if (!participant) return null;

  const traits = `${participant.appearance} ${participant.fingerprint.tags.join(" ")}`;
  const style = deriveCatStyle(participant.nickname, traits, isMe ? myCatOverride : undefined);
  const schedule = getParticipantSchedule(participant);
  const hasGitHub = Boolean(participant.sourceUrl?.includes("github.com"));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="text-sm font-semibold text-[#131517]">
            {isMe ? "我的猫猫档案与日程" : `${participant.nickname} 的猫猫档案`}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#8c9196] transition-colors hover:bg-black/[0.05] hover:text-[#131517]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cat Hero */}
        <div className="mt-5 flex items-center gap-4">
          <div className="rounded-2xl bg-[#f7f8f9] p-2">
            <CatAvatar
              seed={participant.nickname}
              traits={traits}
              size={68}
              override={isMe ? myCatOverride : undefined}
            />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#131517]">{participant.nickname}</h2>
            <p className="mt-0.5 text-sm text-[#5f6368]">
              {style.coatName} · {style.accessoryLabel}
            </p>
            <p className="mt-1 text-xs text-[#8c9196]">
              {participant.fingerprint.tags.join(" · ")}
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-2xl bg-[#f7f8f9] p-4 text-sm leading-relaxed text-[#131517]">
          {participant.fingerprint.hiddenHook}
        </p>

        {/* Self-Only: Customize My Cat Look */}
        {isMe && (
          <section className="mt-6 border-t border-black/[0.06] pt-5">
            <h3 className="text-sm font-semibold text-[#131517]">定制我的猫猫形象</h3>

            <div className="mt-3">
              <div className="text-xs text-[#8c9196]">毛色</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAT_COATS.map((coat, index) => (
                  <button
                    key={coat.coatName}
                    type="button"
                    onClick={() => onUpdateMyCat({ ...myCatOverride, coatIndex: index })}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${
                      style.coatIndex === index
                        ? "bg-[#131517] text-white"
                        : "bg-[#f7f8f9] text-[#5f6368] hover:bg-black/[0.07]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-black/15"
                      style={{ backgroundColor: coat.body }}
                    />
                    {coat.coatName}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs text-[#8c9196]">专属配饰</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAT_ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onUpdateMyCat({ ...myCatOverride, accessory: acc.id })}
                    className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                      style.accessory === acc.id
                        ? "bg-[#131517] text-white"
                        : "bg-[#f7f8f9] text-[#5f6368] hover:bg-black/[0.07]"
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Connected Information Sources */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="text-sm font-semibold text-[#131517]">
            {isMe ? "已连接的信息源" : "TA 公开的信息源"}
          </h3>
          <div className="mt-3 divide-y divide-black/[0.05] rounded-2xl bg-[#f7f8f9] px-4 text-sm">
            <div className="flex items-center justify-between py-3">
              <span className="font-medium text-[#131517]">GitHub</span>
              {hasGitHub && participant.sourceUrl ? (
                <a
                  href={participant.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  已连接
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : isMe ? (
                <Link href="/" className="text-xs font-medium text-[#131517] underline">
                  去首页连接
                </Link>
              ) : (
                <span className="text-xs text-[#8c9196]">未公开</span>
              )}
            </div>

            {isMe && (
              <>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">网易云音乐</span>
                  <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">即刻 / 小红书</span>
                  <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">Personal Agent 协议</span>
                  <Link href="/skill.md" target="_blank" className="text-xs font-medium text-[#131517] underline">
                    /skill.md 已开放
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Public Schedule (Multi-Tenant Cross-Event Visibility) */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#131517]">
            <Calendar className="h-4 w-4 text-[#5f6368]" />
            {isMe ? "我的本周公开日程" : "TA 的本周公开日程"}
          </h3>
          <div className="mt-3 space-y-2.5">
            {schedule.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  onSwitchEvent?.(item.slug);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-[#f7f8f9] px-4 py-3 text-left transition-colors hover:bg-black/[0.05]"
              >
                <div>
                  <div className="text-sm font-medium text-[#131517]">{item.title}</div>
                  <div className="mt-0.5 text-xs text-[#8c9196]">
                    {item.time} · {item.venue}
                  </div>
                </div>
                <span className="text-xs text-[#5f6368]">看场地 →</span>
              </button>
            ))}
          </div>
        </section>

        {/* Action Footer for Peer Cat */}
        {!isMe && onChatWithPeer && (
          <div className="mt-auto pt-6">
            <button
              type="button"
              onClick={() => {
                onClose();
                onChatWithPeer();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2a2e33]"
            >
              <Sparkles className="h-4 w-4" />
              让我的猫猫和 {participant.nickname} 的猫猫聊聊
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
