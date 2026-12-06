"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, Check, ExternalLink, Loader2, LogOut, MapPin, Sparkles, X } from "lucide-react";
import type { CatConfig, WorldUserProfile } from "@/lib/world-types";
import { GitHubMark } from "@/components/SiteHeader";
import {
  CAT_ACCESSORIES,
  CAT_COATS,
  CatAvatar,
  deriveCatStyle,
} from "@/components/CatAvatar";

interface CatProfileDrawerProps {
  open: boolean;
  mode: "self" | "peer";
  me: WorldUserProfile | null;
  peer?: WorldUserProfile | null;
  onAdopted: (user: WorldUserProfile) => void;
  onUpdatedMe: (user: WorldUserProfile) => void;
  onLogout: () => void;
  onClose: () => void;
  onChatWithPeer?: (peer: WorldUserProfile) => void;
}

export function CatProfileDrawer({
  open,
  mode,
  me,
  peer,
  onAdopted,
  onUpdatedMe,
  onLogout,
  onClose,
  onChatWithPeer,
}: CatProfileDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const oauthHref = `/api/auth/github?returnTo=${encodeURIComponent(pathname || "/")}`;
  const [adoptTab, setAdoptTab] = useState<"bio" | "github">("bio");
  const [ghInput, setGhInput] = useState("");
  const [nicknameInput, setNicknameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [spotTraitInput, setSpotTraitInput] = useState("");
  const [selfSpotDraft, setSelfSpotDraft] = useState<string | null>(null);
  const [savedSpotToast, setSavedSpotToast] = useState(false);
  const [editingGithub, setEditingGithub] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingLook, setSavingLook] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;
  const isSelf = mode === "self";
  const target = isSelf ? me : peer;
  if (!isSelf && !target) return null;

  const handleAdoptOrBindGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload =
        adoptTab === "github" || editingGithub
          ? {
              userId: isSelf ? me?.id : undefined,
              githubUsername: ghInput.trim(),
              spotTrait: spotTraitInput.trim() || undefined,
              catConfig: me?.catConfig,
            }
          : {
              userId: isSelf ? me?.id : undefined,
              nickname: nicknameInput.trim(),
              rawBio: bioInput.trim(),
              spotTrait: spotTraitInput.trim() || undefined,
              catConfig: me?.catConfig,
            };

      const res = await fetch("/api/world/adopt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "操作失败");
        return;
      }

      onAdopted(data.user);
      setEditingGithub(false);
      setGhInput("");
    } catch {
      setError("网络请求失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handlePersistLook = async (nextPatch: CatConfig) => {
    if (!me) return;
    const nextConfig = { ...me.catConfig, ...nextPatch };
    // Optimistic UI update
    onUpdatedMe({ ...me, catConfig: nextConfig });
    setSavingLook(true);
    try {
      const res = await fetch("/api/world/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: me.id, catConfig: nextConfig }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdatedMe(data.user);
      }
    } finally {
      setSavingLook(false);
    }
  };

  // CASE 1: Logged-out visitor adopting their own tenant cat
  if (isSelf && !me) {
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

          <div className="mt-7 flex flex-col items-center text-center">
            <div className="rounded-3xl bg-[#f7f8f9] p-3">
              <CatAvatar
                seed={ghInput || nicknameInput || "Mewt"}
                traits={bioInput || "agent 眼镜"}
                size={76}
                walking
              />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[#131517]">
              生成属于你的数字猫猫
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5f6368]">
              连接公开信息源或写一句话，让猫猫替你去街区房间里探路与交朋友。
            </p>
          </div>

          {/* Primary GitHub OAuth 2.0 Login */}
          <div className="mt-6">
            <a
              href={oauthHref}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#2a2e33]"
            >
              <GitHubMark className="h-4 w-4" />
              <span>使用 GitHub 授权登录</span>
            </a>
            <p className="mt-2 text-center text-xs text-[#8c9196]">
              标准 OAuth 2.0 只读公开资料与仓库，跨设备同步你的猫猫与日程
            </p>
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-[#8c9196]">
            <div className="h-px flex-1 bg-black/[0.06]" />
            <span>或免密码快速领养</span>
            <div className="h-px flex-1 bg-black/[0.06]" />
          </div>

          {/* Fallback Source Switcher */}
          <div className="grid grid-cols-2 rounded-full bg-[#f7f8f9] p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setAdoptTab("bio");
                setError(null);
              }}
              className={`rounded-full py-2 font-medium transition-colors ${
                adoptTab === "bio" ? "bg-white text-[#131517] shadow-xs" : "text-[#5f6368]"
              }`}
            >
              直接起名领养
            </button>
            <button
              type="button"
              onClick={() => {
                setAdoptTab("github");
                setError(null);
              }}
              className={`rounded-full py-2 font-medium transition-colors ${
                adoptTab === "github" ? "bg-white text-[#131517] shadow-xs" : "text-[#5f6368]"
              }`}
            >
              GitHub ID 预览
            </button>
          </div>

          <form onSubmit={handleAdoptOrBindGitHub} className="mt-4 space-y-3">
            {adoptTab === "github" ? (
              <input
                type="text"
                value={ghInput}
                onChange={(e) => setGhInput(e.target.value)}
                placeholder="输入 GitHub 用户名（如 LewisZhouCC）"
                className="w-full rounded-xl bg-[#f7f8f9] px-4 py-3 text-sm text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
              />
            ) : (
              <>
                <input
                  type="text"
                  value={nicknameInput}
                  onChange={(e) => setNicknameInput(e.target.value)}
                  placeholder="怎么称呼你（必填，如 阿明）"
                  className="w-full rounded-xl bg-[#f7f8f9] px-4 py-3 text-sm text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
                />
                <textarea
                  rows={2}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="选填：最近在折腾什么（不填也能直接建号入场）"
                  className="w-full resize-none rounded-xl bg-[#f7f8f9] px-4 py-3 text-sm text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
                />
              </>
            )}

            <input
              type="text"
              value={spotTraitInput}
              onChange={(e) => setSpotTraitInput(e.target.value)}
              placeholder="你在现场的位置/穿搭特征（推荐，如：右排长桌 · 穿黑卫衣戴眼镜）"
              className="w-full rounded-xl bg-[#f7f8f9] px-4 py-3 text-sm text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
            />

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={
                loading || (adoptTab === "github" ? !ghInput.trim() : !nicknameInput.trim())
              }
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2a2e33] disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在生成专属猫猫…
                </>
              ) : (
                "领养猫猫并进入街区"
              )}
            </button>
          </form>

          <div className="mt-8 divide-y divide-black/[0.05] rounded-2xl bg-[#f7f8f9] px-4 text-sm">
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">网易云音乐</span>
              <span className="text-xs text-[#8c9196]">即将支持</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">即刻 / 小红书</span>
              <span className="text-xs text-[#8c9196]">即将支持</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5f6368]">通用 Personal Agent</span>
              <Link
                href="/skill.md"
                target="_blank"
                className="text-xs font-medium text-[#131517] underline"
              >
                /skill.md 协议直连
              </Link>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  // CASE 2: Viewing Self Profile OR Viewing Peer Cat Profile (100% D1-backed)
  const user = target!;
  const traits = user.fingerprint.tags.join(" ");
  const style = deriveCatStyle(user.nickname, traits, user.catConfig);
  const myJoinedSlugs = new Set((me?.joinedEvents || []).map((e) => e.slug));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="text-sm font-semibold text-[#131517]">
            {isSelf ? "我的猫猫主页" : `${user.nickname} 的猫猫主页`}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#8c9196] transition-colors hover:bg-black/[0.05] hover:text-[#131517]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cat Identity Header */}
        <div className="mt-5 flex items-center gap-4">
          <div className="rounded-2xl bg-[#f7f8f9] p-2">
            <CatAvatar
              seed={user.nickname}
              traits={traits}
              size={68}
              override={user.catConfig}
            />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#131517]">{user.nickname}</h2>
            <p className="mt-0.5 text-sm text-[#5f6368]">
              {style.coatName} · {style.accessoryLabel}
              {savingLook && <span className="ml-2 text-xs text-[#8c9196]">保存中…</span>}
            </p>
            <p className="mt-1 text-xs text-[#8c9196]">
              {user.fingerprint.tags.join(" · ")}
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-2xl bg-[#f7f8f9] p-4 text-sm leading-relaxed text-[#131517]">
          {user.fingerprint.hiddenHook}
        </p>

        {/* Physical Spot / Outfit Recognition Trait */}
        {isSelf ? (
          <section className="mt-5 rounded-2xl bg-[#f7f8f9] p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#131517]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                我的现场位置 / 穿搭特征（约好面基后对方可见）
              </span>
              {savedSpotToast && (
                <span className="inline-flex items-center gap-0.5 text-emerald-700">
                  <Check className="h-3 w-3" /> 已同步
                </span>
              )}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={selfSpotDraft ?? user.catConfig.spotTrait ?? ""}
                onChange={(e) => setSelfSpotDraft(e.target.value)}
                placeholder="如：靠窗第二排 · 黑框眼镜灰卫衣"
                className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-xs text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
              />
              <button
                type="button"
                onClick={async () => {
                  const val = (selfSpotDraft ?? user.catConfig.spotTrait ?? "").trim();
                  await handlePersistLook({ spotTrait: val });
                  setSelfSpotDraft(null);
                  setSavedSpotToast(true);
                  setTimeout(() => setSavedSpotToast(false), 1800);
                }}
                className="shrink-0 rounded-xl bg-[#131517] px-3 py-2 text-xs font-medium text-white hover:bg-[#2a2e33]"
              >
                保存
              </button>
            </div>
          </section>
        ) : (
          user.catConfig.spotTrait && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950 ring-1 ring-emerald-500/20">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>
                <strong className="font-semibold">TA 的现场特征：</strong>
                {user.catConfig.spotTrait}
              </span>
            </div>
          )
        )}

        {/* Self-Only: D1-Persisted Cat Outfit Customizer */}
        {isSelf && (
          <section className="mt-6 border-t border-black/[0.06] pt-5">
            <h3 className="text-sm font-semibold text-[#131517]">装扮我的猫猫（所有人可见）</h3>

            <div className="mt-3">
              <div className="text-xs text-[#8c9196]">毛色</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAT_COATS.map((coat, index) => (
                  <button
                    key={coat.coatName}
                    type="button"
                    onClick={() => handlePersistLook({ coatIndex: index })}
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
              <div className="text-xs text-[#8c9196]">随身配饰</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAT_ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handlePersistLook({ accessory: acc.id })}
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

        {/* Information Sources */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="text-sm font-semibold text-[#131517]">
            {isSelf ? "我的信息源连接" : "TA 公开的信息源"}
          </h3>

          <div className="mt-3 divide-y divide-black/[0.05] rounded-2xl bg-[#f7f8f9] px-4 text-sm">
            <div className="py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-[#131517]">GitHub</span>
                  {user.githubUsername && (
                    <span className="ml-2 text-xs text-emerald-700">@{user.githubUsername}</span>
                  )}
                </div>

                {isSelf ? (
                  <div className="flex items-center gap-2.5">
                    <a
                      href={oauthHref}
                      className="inline-flex items-center gap-1 rounded-full bg-[#131517] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2a2e33]"
                    >
                      <GitHubMark className="h-3 w-3" />
                      <span>{user.githubUsername ? "重新授权" : "OAuth 授权绑定"}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGithub((v) => !v);
                        setGhInput(user.githubUsername || "");
                        setError(null);
                      }}
                      className="text-xs text-[#5f6368] underline underline-offset-4 hover:text-[#131517]"
                    >
                      {editingGithub ? "收起" : "填 ID"}
                    </button>
                    {user.sourceUrl && (
                      <a
                        href={user.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="在新窗口查看 GitHub"
                        className="text-[#8c9196] hover:text-[#131517]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ) : user.sourceUrl ? (
                  <a
                    href={user.sourceUrl}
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

              {user.repos.length > 0 && !editingGithub && (
                <div className="mt-1 text-xs text-[#8c9196]">
                  公开仓库：{user.repos.slice(0, 3).join(" / ")}
                </div>
              )}

              {isSelf && editingGithub && (
                <form onSubmit={handleAdoptOrBindGitHub} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={ghInput}
                    onChange={(e) => setGhInput(e.target.value)}
                    placeholder="输入 GitHub 用户名"
                    className="min-w-0 flex-1 rounded-lg bg-white px-3 py-1.5 text-xs text-[#131517] ring-1 ring-black/[0.1] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading || !ghInput.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#131517] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                  >
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "同步"}
                  </button>
                </form>
              )}
              {isSelf && error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
            </div>

            {isSelf && (
              <>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">网易云音乐</span>
                  <span className="text-xs text-[#8c9196]">即将支持</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#5f6368]">即刻 / 小红书</span>
                  <span className="text-xs text-[#8c9196]">即将支持</span>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Real D1 Cross-Room Schedule */}
        <section className="mt-6 border-t border-black/[0.06] pt-5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#131517]">
            <Calendar className="h-4 w-4 text-[#5f6368]" />
            {isSelf ? "我的猫猫已进场的房间" : "TA 的猫猫还在这些房间"}
          </h3>

          {user.joinedEvents.length === 0 ? (
            <p className="mt-3 text-xs text-[#8c9196]">
              还没有进入任何房间，去街区地图放猫猫出去逛逛吧。
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {user.joinedEvents.map((ev) => {
                const isShared = !isSelf && myJoinedSlugs.has(ev.slug);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      router.push(`/events/${ev.slug}`);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl bg-[#f7f8f9] px-4 py-3 text-left transition-colors hover:bg-black/[0.05]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-[#131517]">
                          {ev.title}
                        </span>
                        {isShared && (
                          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                            同场偶遇
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[#8c9196]">
                        {ev.timeLabel} · {ev.location}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-[#5f6368]">进房间 →</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Footer Action */}
        <div className="mt-auto pt-6">
          {isSelf ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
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
                  onChatWithPeer(user);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2a2e33]"
              >
                <Sparkles className="h-4 w-4" />
                让我的猫猫和 {user.nickname} 的猫猫聊聊
              </button>
            )
          )}
        </div>
      </aside>
    </div>
  );
}
