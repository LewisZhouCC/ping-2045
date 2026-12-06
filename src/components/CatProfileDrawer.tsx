"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, ExternalLink, Loader2, LogOut, Sparkles, X } from "lucide-react";
import type { Participant } from "@/lib/types";
import type { MewtSession } from "@/lib/use-mewt-session";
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

export function getParticipantSchedule(p: {
  nickname: string;
  rawBio?: string;
  tags: string[];
}): PublicScheduleItem[] {
  const base: PublicScheduleItem[] = [
    {
      title: "Ship it Sunday · 漕河泾压轴场",
      time: "今天 12:00",
      venue: "漕河泾 AI Hacker House",
      slug: "ship-it-sunday",
    },
  ];
  const text = `${p.nickname} ${p.rawBio || ""} ${p.tags.join(" ")}`.toLowerCase();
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
  open: boolean;
  mode: "self" | "peer";
  session: MewtSession | null;
  peerParticipant?: Participant | null;
  onSaveSession: (next: MewtSession | null) => void;
  onUpdateMyCat: (next: { coatIndex?: number; accessory?: CatAccessory }) => void;
  onClose: () => void;
  onSwitchEvent?: (slug: string) => void;
  onChatWithPeer?: () => void;
}

export function CatProfileDrawer({
  open,
  mode,
  session,
  peerParticipant,
  onSaveSession,
  onUpdateMyCat,
  onClose,
  onSwitchEvent,
  onChatWithPeer,
}: CatProfileDrawerProps) {
  const [editingGithub, setEditingGithub] = useState(false);
  const [ghInput, setGhInput] = useState("");
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);

  if (!open) return null;
  if (mode === "peer" && !peerParticipant) return null;

  const isSelf = mode === "self";

  const handleBindGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ghInput.trim()) return;
    setGhError(null);
    setGhLoading(true);
    try {
      const res = await fetch("/api/agent/from-github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: ghInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGhError(data.error || "连接失败");
        return;
      }

      onSaveSession({
        participantId: data.participantId,
        agentId: data.agent.id,
        nickname: data.profile.displayName,
        githubUsername: data.profile.username,
        sourceUrl: `https://github.com/${data.profile.username}`,
        tags: data.profile.fingerprint.tags,
        hiddenHook: data.profile.fingerprint.hiddenHook,
        repoNames: data.profile.repoNames,
        catOverride: session?.catOverride || {},
      });
      setEditingGithub(false);
      setGhInput("");
    } catch {
      setGhError("网络异常，请重试");
    } finally {
      setGhLoading(false);
    }
  };

  // Unauthenticated / No Cat Adopted Yet (Self Mode Onboarding inside Drawer)
  if (isSelf && !session) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]">
        <div className="absolute inset-0" onClick={onClose} />
        <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
            <div className="text-sm font-semibold text-[#131517]">领养你的数字猫猫</div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[#8c9196] hover:bg-black/[0.05] hover:text-[#131517]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 flex flex-col items-center text-center">
            <div className="rounded-3xl bg-[#f7f8f9] p-3">
              <CatAvatar seed={ghInput || "NewCat"} traits="agent 眼镜" size={76} walking />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[#131517]">
              连接你的信息源，生成专属猫猫
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5f6368]">
              每个账号独立拥有一只数字猫猫和专属日程。当前首选支持 GitHub 公开信息源，后续可扩展更多平台。
            </p>
          </div>

          <form onSubmit={handleBindGitHub} className="mt-7 space-y-3">
            <label className="block text-xs font-medium text-[#5f6368]">
              连接 GitHub 公开主页
            </label>
            <input
              type="text"
              value={ghInput}
              onChange={(e) => setGhInput(e.target.value)}
              placeholder="输入 GitHub 用户名（如 LewisZhouCC）"
              className="w-full rounded-xl bg-[#f7f8f9] px-4 py-3 text-sm text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
            />
            {ghError && <p className="text-xs text-red-600">{ghError}</p>}
            <button
              type="submit"
              disabled={ghLoading || !ghInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2a2e33] disabled:opacity-40"
            >
              {ghLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在读取公开仓库生成猫猫…
                </>
              ) : (
                "连接 GitHub 并领养猫猫"
              )}
            </button>
          </form>

          <div className="mt-8 divide-y divide-black/[0.05] rounded-2xl bg-[#f7f8f9] px-4 text-sm">
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">网易云音乐</span>
              <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">即刻 / 小红书</span>
              <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">通用 Personal Agent</span>
              <Link
                href="/skill.md"
                target="_blank"
                className="text-xs font-medium text-[#131517] underline"
              >
                通过 /skill.md 直连
              </Link>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  // Unified View Data (either current logged-in tenant or peer cat)
  const displayName = isSelf ? session!.nickname : peerParticipant!.nickname;
  const tags = isSelf ? session!.tags : peerParticipant!.fingerprint.tags;
  const hiddenHook = isSelf ? session!.hiddenHook : peerParticipant!.fingerprint.hiddenHook;
  const sourceUrl = isSelf ? session!.sourceUrl : peerParticipant!.sourceUrl;
  const override = isSelf ? session!.catOverride : undefined;
  const traits = `${tags.join(" ")} ${isSelf ? "" : peerParticipant!.appearance}`;
  const style = deriveCatStyle(displayName, traits, override);
  const schedule = getParticipantSchedule({
    nickname: displayName,
    rawBio: isSelf ? hiddenHook : peerParticipant!.rawBio,
    tags,
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="text-sm font-semibold text-[#131517]">
            {isSelf ? "我的猫猫主页" : `${displayName} 的猫猫主页`}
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
            <CatAvatar seed={displayName} traits={traits} size={68} override={override} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#131517]">{displayName}</h2>
            <p className="mt-0.5 text-sm text-[#5f6368]">
              {style.coatName} · {style.accessoryLabel}
            </p>
            <p className="mt-1 text-xs text-[#8c9196]">{tags.join(" · ")}</p>
          </div>
        </div>

        <p className="mt-4 rounded-2xl bg-[#f7f8f9] p-4 text-sm leading-relaxed text-[#131517]">
          {hiddenHook}
        </p>

        {/* Self-Only: Customize My Cat Look */}
        {isSelf && (
          <section className="mt-6 border-t border-black/[0.06] pt-5">
            <h3 className="text-sm font-semibold text-[#131517]">定制我的猫猫形象</h3>

            <div className="mt-3">
              <div className="text-xs text-[#8c9196]">毛色</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAT_COATS.map((coat, index) => (
                  <button
                    key={coat.coatName}
                    type="button"
                    onClick={() => onUpdateMyCat({ ...session!.catOverride, coatIndex: index })}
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
                    onClick={() => onUpdateMyCat({ ...session!.catOverride, accessory: acc.id })}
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

        {/* Connected Information Sources (Inline Management for Self!) */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="text-sm font-semibold text-[#131517]">
            {isSelf ? "我的信息源连接" : "TA 公开的信息源"}
          </h3>

          <div className="mt-3 divide-y divide-black/[0.05] rounded-2xl bg-[#f7f8f9] px-4 text-sm">
            <div className="py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-[#131517]">GitHub</span>
                  {isSelf && session?.githubUsername && (
                    <span className="ml-2 text-xs text-emerald-700">
                      @{session.githubUsername}
                    </span>
                  )}
                </div>

                {isSelf ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGithub((v) => !v);
                        setGhInput(session?.githubUsername || "");
                        setGhError(null);
                      }}
                      className="text-xs font-medium text-[#131517] underline underline-offset-4 hover:opacity-70"
                    >
                      {editingGithub ? "取消" : session?.githubUsername ? "更换账号" : "连接"}
                    </button>
                    {sourceUrl && (
                      <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="在新窗口打开 GitHub"
                        className="text-[#8c9196] hover:text-[#131517]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ) : sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                  >
                    查看主页
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs text-[#8c9196]">未公开</span>
                )}
              </div>

              {isSelf && session?.repoNames && session.repoNames.length > 0 && !editingGithub && (
                <div className="mt-1 text-xs text-[#8c9196]">
                  已同步仓库：{session.repoNames.slice(0, 3).join(" / ")}
                </div>
              )}

              {isSelf && editingGithub && (
                <form onSubmit={handleBindGitHub} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={ghInput}
                    onChange={(e) => setGhInput(e.target.value)}
                    placeholder="输入新 GitHub 用户名"
                    className="min-w-0 flex-1 rounded-lg bg-white px-3 py-1.5 text-xs text-[#131517] ring-1 ring-black/[0.1] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={ghLoading || !ghInput.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#131517] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                  >
                    {ghLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "更新"}
                  </button>
                </form>
              )}
              {isSelf && ghError && <p className="mt-1.5 text-xs text-red-600">{ghError}</p>}
            </div>

            {isSelf && (
              <>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">网易云音乐</span>
                  <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">即刻 / 小红书</span>
                  <span className="text-xs text-[#8c9196]">暂未支持 · 规划中</span>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Public Schedule (Cross-Event Multi-Tenant Visibility) */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#131517]">
            <Calendar className="h-4 w-4 text-[#5f6368]" />
            {isSelf ? "我的本周公开日程" : "TA 的本周公开日程"}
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
                <span className="text-xs text-[#5f6368]">进场地 →</span>
              </button>
            ))}
          </div>
        </section>

        {/* Bottom Footer Action */}
        <div className="mt-auto pt-6">
          {isSelf ? (
            <button
              type="button"
              onClick={() => {
                onSaveSession(null);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-black/[0.1] py-2.5 text-xs font-medium text-[#5f6368] transition-colors hover:bg-black/[0.04] hover:text-[#131517]"
            >
              <LogOut className="h-3.5 w-3.5" />
              切换 / 退出当前猫猫身份
            </button>
          ) : (
            onChatWithPeer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onChatWithPeer();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2a2e33]"
              >
                <Sparkles className="h-4 w-4" />
                让我的猫猫和 {displayName} 的猫猫聊聊
              </button>
            )
          )}
        </div>
      </aside>
    </div>
  );
}
