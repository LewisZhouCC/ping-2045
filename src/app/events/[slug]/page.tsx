"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
} from "lucide-react";
import type {
  WorldAttendance,
  WorldEncounter,
  WorldEvent,
  WorldUser,
  WorldUserProfile,
} from "@/lib/world-types";
import { useMewtUserId } from "@/lib/use-mewt-session";
import { SiteHeader } from "@/components/SiteHeader";
import { AgentPlayground } from "@/components/AgentPlayground";
import { CatAvatar } from "@/components/CatAvatar";
import { CatProfileDrawer } from "@/components/CatProfileDrawer";
import { downloadHubEventIcs } from "@/lib/ics";

export default function RoomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { userId, hydrated, setUserId } = useMewtUserId();

  const [event, setEvent] = useState<WorldEvent | null>(null);
  const [cats, setCats] = useState<WorldUserProfile[]>([]);
  const [me, setMe] = useState<WorldUserProfile | null>(null);
  const [myAttendance, setMyAttendance] = useState<WorldAttendance | null>(null);
  const [encounters, setEncounters] = useState<WorldEncounter[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeEncounter, setActiveEncounter] = useState<WorldEncounter | null>(null);
  const [revealedTurns, setRevealedTurns] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomShareUrl, setRoomShareUrl] = useState("https://ping.lewiszhou.dev");
  const [siteOrigin, setSiteOrigin] = useState("https://ping.lewiszhou.dev");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [sendingNote, setSendingNote] = useState(false);

  const requestedEncounterIdRef = useRef<string | null>(null);
  const playedRequestedRef = useRef<string | null>(null);
  const latestSeenActivityTsRef = useRef<number>(0);

  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    mode: "self" | "peer";
    peer?: WorldUserProfile | null;
  }>({ open: false, mode: "self", peer: null });

  const fetchRoom = useCallback(
    async (uid: string | null) => {
      try {
        const qs = uid ? `?userId=${encodeURIComponent(uid)}` : "";
        const res = await fetch(`/api/world/events/${encodeURIComponent(slug)}${qs}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        setEvent(data.event);
        setCats(data.cats || []);
        setMe(data.me || null);
        setMyAttendance(data.myAttendance || null);
        setEncounters(data.encounters || []);
        const resolvedUid = data.me?.id || uid;
        if (data.me?.id && data.me.id !== uid) {
          setUserId(data.me.id);
        }

        const allEncounters: WorldEncounter[] = data.encounters || [];
        const targetEncId = requestedEncounterIdRef.current;

        // 1. If URL carries ?encounter=<id>, auto-focus & replay that exact cat-to-cat interaction!
        if (targetEncId && playedRequestedRef.current !== targetEncId) {
          const requested = allEncounters.find((e) => e.id === targetEncId);
          if (requested) {
            playedRequestedRef.current = targetEncId;
            setActiveEncounter(requested);
            setRevealedTurns(1);
            setCardRevealed(true);
            return;
          }
        }

        // 2. Keep activeEncounter synced with fresh notes, OR auto-focus if another cat just pinged me!
        setActiveEncounter((prev) => {
          if (resolvedUid) {
            // Check if a brand-new inbound encounter or peer note arrived since last check
            for (const enc of allEncounters) {
              if (enc.userA.id !== resolvedUid && enc.userB.id !== resolvedUid) continue;
              const lastNoteFromPeer = (enc.notes || [])
                .filter((n) => n.recipientId === resolvedUid)
                .at(-1);
              const newestInboundTs = Math.max(
                enc.userB.id === resolvedUid ? enc.createdAt : 0,
                lastNoteFromPeer?.createdAt || 0
              );
              if (
                latestSeenActivityTsRef.current > 0 &&
                newestInboundTs > latestSeenActivityTsRef.current
              ) {
                latestSeenActivityTsRef.current = newestInboundTs;
                setRevealedTurns(enc.dialogue.length);
                setCardRevealed(true);
                return enc;
              }
              if (newestInboundTs > latestSeenActivityTsRef.current) {
                latestSeenActivityTsRef.current = newestInboundTs;
              }
            }
            if (latestSeenActivityTsRef.current === 0) {
              latestSeenActivityTsRef.current = Date.now();
            }
          }

          if (prev) {
            const refreshed = allEncounters.find((e) => e.id === prev.id);
            return refreshed || prev;
          }
          if (!resolvedUid) return null;
          const mine = allEncounters.find(
            (e: WorldEncounter) => e.userA.id === resolvedUid || e.userB.id === resolvedUid
          );
          if (mine) {
            setRevealedTurns(mine.dialogue.length);
            setCardRevealed(true);
            return mine;
          }
          return null;
        });
      } catch {
        // silent retry
      } finally {
        setLoading(false);
      }
    },
    [slug, setUserId]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSiteOrigin(window.location.origin);
      setRoomShareUrl(`${window.location.origin}/events/${slug}`);
      const params = new URLSearchParams(window.location.search);
      const encParam = params.get("encounter");
      if (encParam) {
        requestedEncounterIdRef.current = encParam;
      }
      const authErr = params.get("auth_error");
      if (authErr) {
        setError(
          authErr === "oauth_not_configured"
            ? "服务端尚未配置 GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET 密钥，请先完成配置或使用一句话领养。"
            : "GitHub 授权登录未完成，请重试。"
        );
        params.delete("auth_error");
        const nextQs = params.toString();
        window.history.replaceState(
          {},
          "",
          `${window.location.pathname}${nextQs ? `?${nextQs}` : ""}`
        );
      }
    }
    if (!hydrated) return;
    fetchRoom(userId);
    const timer = setInterval(() => fetchRoom(userId), 3000);
    return () => clearInterval(timer);
  }, [hydrated, userId, slug, fetchRoom]);

  // Progressive speech bubble animation when a new encounter starts
  useEffect(() => {
    if (!activeEncounter) {
      setRevealedTurns(0);
      setCardRevealed(false);
      return;
    }
    const total = activeEncounter.dialogue.length;
    if (revealedTurns < total) {
      const t = setTimeout(() => setRevealedTurns((n) => n + 1), 950);
      return () => clearTimeout(t);
    } else if (!cardRevealed) {
      const t = setTimeout(() => setCardRevealed(true), 400);
      return () => clearTimeout(t);
    }
  }, [activeEncounter, revealedTurns, cardRevealed]);

  const handleJoinRoom = async () => {
    if (!me || !event) {
      setDrawerState({ open: true, mode: "self", peer: null });
      return;
    }
    setJoining(true);
    try {
      await fetch("/api/world/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: me.id, eventId: event.id, state: "joined" }),
      });
      await fetchRoom(me.id);
    } finally {
      setJoining(false);
    }
  };

  const handleStartChat = async (targetPeerId?: string) => {
    if (!me) {
      setDrawerState({ open: true, mode: "self", peer: null });
      return;
    }
    setError(null);
    setChatting(true);
    try {
      const res = await fetch(`/api/world/events/${encodeURIComponent(slug)}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: me.id, targetPeerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "搭话失败");
        return;
      }
      setRevealedTurns(1);
      setCardRevealed(true);
      setActiveEncounter(data.encounter);
      if (typeof window !== "undefined" && data.encounter?.id) {
        window.history.replaceState(
          {},
          "",
          `${window.location.pathname}?encounter=${encodeURIComponent(data.encounter.id)}`
        );
      }
      await fetchRoom(me.id);
    } catch {
      setError("网络异常，请重试");
    } finally {
      setChatting(false);
    }
  };

  const handleSelectCatOnCanvas = (cat: WorldUser) => {
    const fullProfile = cats.find((c) => c.id === cat.id);
    if (!fullProfile) return;
    if (me && fullProfile.id === me.id) {
      setDrawerState({ open: true, mode: "self", peer: null });
    } else {
      setDrawerState({ open: true, mode: "peer", peer: fullProfile });
    }
  };

  const isJoined = myAttendance?.state === "joined";
  const myEncounters = me
    ? encounters.filter((e) => e.userA.id === me.id || e.userB.id === me.id)
    : [];

  return (
    <div className="min-h-screen bg-[#f7f8f9] text-[#131517]">
      <SiteHeader
        me={me}
        onOpenMyProfile={() => setDrawerState({ open: true, mode: "self", peer: null })}
      />

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-1">
        {/* Clean Back Breadcrumb — NO redundant multi-event tabs! */}
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#5f6368] transition-colors duration-150 hover:text-[#131517]"
          >
            <ArrowLeft className="h-4 w-4" />
            返回猫猫街区地图
          </Link>
        </div>

        {loading || !event ? (
          <div className="flex h-96 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#5f6368]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 8 Columns: Single Focused Room Header + Full-Size Playground */}
            <section className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-[#131517] sm:text-3xl">
                    {event.title}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-[#5f6368]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-4 w-4 text-[#8c9196]" />
                      {event.timeLabel}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4 text-[#8c9196]" />
                      {event.location}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums font-medium text-[#131517]">
                      {event.costCny === 0 ? "免费入场" : `AA ¥${event.costCny}`}
                    </span>
                  </div>
                </div>

                {/* Primary First-Person Room CTA */}
                <div className="flex items-center gap-2.5">
                  {!isJoined && (
                    <button
                      type="button"
                      disabled={joining}
                      onClick={handleJoinRoom}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-[#131517] ring-1 ring-black/[0.1] transition-colors hover:bg-black/[0.04]"
                    >
                      {joining ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      派我的猫猫进场
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={chatting}
                    onClick={() => handleStartChat()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#131517] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-transform duration-150 hover:bg-[#2a2e33] active:scale-[0.98] disabled:opacity-50"
                  >
                    {chatting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {me ? `让 ${me.nickname} 的猫猫找朋友聊聊` : "先领养我的猫猫再交朋友"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 ring-1 ring-red-200">
                  {error}
                </div>
              )}

              <AgentPlayground
                cats={cats}
                venueType={event.venueType}
                venueLabel={event.location}
                myUserId={me?.id || null}
                activeEncounter={activeEncounter}
                revealedTurns={revealedTurns}
                onSelectCat={handleSelectCatOnCanvas}
              />
            </section>

            {/* Right 4 Columns: Meetup Invitation Card + My Chats in This Room + Agent Invite */}
            <aside className="space-y-5 lg:col-span-4">
              {activeEncounter && cardRevealed ? (
                <div className="rounded-3xl bg-white p-6 shadow-[0_1px_3px_rgba(19,21,23,0.04),0_16px_40px_-16px_rgba(19,21,23,0.12)] ring-1 ring-black/[0.06]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-emerald-700">
                      猫猫面基邀约卡 · 已建联
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevealedTurns(1)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#f7f8f9] px-2.5 py-1 text-xs font-medium text-[#5f6368] transition-colors hover:bg-black/[0.06] hover:text-[#131517]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>重播对话</span>
                    </button>
                  </div>

                  <div className="mt-3.5 flex items-center justify-center gap-5 rounded-2xl bg-[#f7f8f9] py-3.5">
                    <div className="flex flex-col items-center">
                      <CatAvatar
                        seed={activeEncounter.userA.nickname}
                        traits={activeEncounter.userA.fingerprint.tags.join(" ")}
                        override={activeEncounter.userA.catConfig}
                        size={48}
                      />
                      <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#131517]">
                        {!activeEncounter.userA.isSeed && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                        {activeEncounter.userA.nickname}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-amber-700">约面基</span>
                    <div className="flex flex-col items-center">
                      <CatAvatar
                        seed={activeEncounter.userB.nickname}
                        traits={activeEncounter.userB.fingerprint.tags.join(" ")}
                        override={activeEncounter.userB.catConfig}
                        size={48}
                      />
                      <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#131517]">
                        {!activeEncounter.userB.isSeed && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                        {activeEncounter.userB.nickname}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-[#131517]">
                    {activeEncounter.resonanceReason}
                  </p>

                  {/* Full 4-Turn Cat-to-Cat Chat Transcript */}
                  <div className="mt-4 space-y-2 rounded-2xl bg-[#f7f8f9] p-3.5">
                    <div className="text-[11px] font-medium text-[#8c9196]">
                      两只猫猫刚在场内聊了什么
                    </div>
                    {activeEncounter.dialogue.map((turn, idx) => {
                      const isSpoken = idx < revealedTurns;
                      const isCurrent = idx === revealedTurns - 1 && revealedTurns < activeEncounter.dialogue.length;
                      return (
                        <div
                          key={idx}
                          className={`rounded-xl px-3 py-2 text-xs leading-relaxed transition-all duration-300 ${
                            isCurrent
                              ? "bg-amber-50 text-[#131517] ring-1 ring-amber-300/70"
                              : isSpoken
                              ? "bg-white text-[#131517]"
                              : "bg-white/50 text-[#8c9196] opacity-55"
                          }`}
                        >
                          <span className="font-semibold text-[#131517]">{turn.speaker}：</span>
                          <span>{turn.text}</span>
                        </div>
                      );
                    })}
                  </div>

                  {(() => {
                    const isParticipant =
                      Boolean(me) &&
                      (activeEncounter.userA.id === me!.id ||
                        activeEncounter.userB.id === me!.id);
                    const peerCat =
                      me && activeEncounter.userA.id === me.id
                        ? activeEncounter.userB
                        : activeEncounter.userA;
                    const peerTrait = peerCat.catConfig.spotTrait;
                    const notes = activeEncounter.notes || [];

                    const sendQuickOrCustomNote = async (text: string) => {
                      if (!me || !text.trim()) return;
                      setSendingNote(true);
                      try {
                        const res = await fetch(
                          `/api/world/encounters/${encodeURIComponent(activeEncounter.id)}/note`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ userId: me.id, note: text.trim() }),
                          }
                        );
                        if (res.ok) {
                          setNoteInput("");
                          await fetchRoom(me.id);
                        }
                      } finally {
                        setSendingNote(false);
                      }
                    };

                    return (
                      <>
                        <div className="mt-3.5 space-y-2 rounded-2xl bg-[#f7f8f9] p-3.5 text-sm text-[#5f6368]">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <div>
                              <span className="font-medium text-[#131517]">
                                {peerCat.nickname} 的现场特征：
                              </span>
                              <span className="text-[#131517]">
                                {peerTrait || "暂未登记座位穿搭，可直接让猫猫捎话问一句"}
                              </span>
                            </div>
                          </div>
                          <div className="border-t border-black/[0.06] pt-2">
                            <span className="font-medium text-[#131517]">破冰第一句：</span>
                            {activeEncounter.icebreaker}
                          </div>
                          <div className="border-t border-black/[0.06] pt-2">
                            <span className="font-medium text-[#131517]">接头暗号：</span>
                            <span className="font-semibold text-emerald-700">
                              「{activeEncounter.secretCode}」
                            </span>
                          </div>
                        </div>

                        {/* Live Cat-Messenger Notes (syncs directly to peer's Webpage & Agent Inbox!) */}
                        {(notes.length > 0 || isParticipant) && (
                          <div className="mt-3.5 rounded-2xl bg-[#f7f8f9] p-3.5">
                            <div className="text-[11px] font-medium text-[#8c9196]">
                              猫猫现场传话（自动送达对方网页与端侧 Agent）
                            </div>

                            {notes.length > 0 && (
                              <div className="mt-2 space-y-1.5">
                                {notes.map((n) => {
                                  const fromMe = Boolean(me && n.senderId === me.id);
                                  return (
                                    <div
                                      key={n.id}
                                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                                        fromMe
                                          ? "bg-[#131517] text-white"
                                          : "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/25"
                                      }`}
                                    >
                                      <span className="font-semibold">
                                        {fromMe ? "我的猫猫捎话" : `${n.senderNickname} 的猫猫捎来`}：
                                      </span>
                                      <span>{n.note}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {isParticipant && (
                              <div className="mt-2.5 space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {["我现在起身过去找你！", "我在咖啡吧台旁等你", "聊完这轮过来碰头"].map(
                                    (preset) => (
                                      <button
                                        key={preset}
                                        type="button"
                                        disabled={sendingNote}
                                        onClick={() => sendQuickOrCustomNote(preset)}
                                        className="rounded-full bg-white px-2.5 py-1 text-[11px] text-[#5f6368] ring-1 ring-black/[0.06] transition-colors hover:bg-black/[0.04] hover:text-[#131517]"
                                      >
                                        {preset}
                                      </button>
                                    )
                                  )}
                                </div>

                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    sendQuickOrCustomNote(noteInput);
                                  }}
                                  className="flex gap-1.5"
                                >
                                  <input
                                    type="text"
                                    value={noteInput}
                                    onChange={(e) => setNoteInput(e.target.value)}
                                    placeholder="报你的座位/衣服，或约碰头地点…"
                                    className="min-w-0 flex-1 rounded-full bg-white px-3.5 py-1.5 text-xs text-[#131517] ring-1 ring-black/[0.08] placeholder:text-[#8c9196] focus:outline-none focus:ring-[#131517]"
                                  />
                                  <button
                                    type="submit"
                                    disabled={sendingNote || !noteInput.trim()}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#131517] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2a2e33] disabled:opacity-40"
                                  >
                                    {sendingNote ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Send className="h-3 w-3" />
                                    )}
                                    <span>捎话</span>
                                  </button>
                                </form>
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            downloadHubEventIcs({
                              title: `${event.title} · 面基 ${peerCat.nickname}`,
                              startIso: event.startIso,
                              location: event.location,
                              whyMatch: `${activeEncounter.resonanceReason}\n对方特征：${
                                peerTrait || "见现场猫猫传话"
                              }\n暗号：${activeEncounter.secretCode}`,
                              source: "Mewt 喵遇",
                            });
                          }}
                          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-[#f7f8f9] px-4 py-2 text-xs font-medium text-[#131517] transition-colors hover:bg-black/[0.06]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          <span>写入日历备忘</span>
                        </button>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="rounded-3xl bg-white p-6 text-center shadow-[0_1px_3px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06]">
                  <div className="mx-auto flex justify-center">
                    <CatAvatar
                      seed={me?.nickname || event.slug}
                      traits={me?.fingerprint.tags.join(" ") || "coffee 眼镜"}
                      override={me?.catConfig}
                      size={56}
                    />
                  </div>
                  <h2 className="mt-3 text-base font-semibold text-[#131517]">
                    {me
                      ? `点选场内任意猫猫，和 TA 交个朋友`
                      : "领养你的猫猫，推门加入这个房间"}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5f6368]">
                    鼠标移到左侧任意猫猫上可暂停查看 TA 去了哪几个房间，也可以直接让你的猫猫过去搭话。
                  </p>
                </div>
              )}

              {/* My Chat History in This Room */}
              {myEncounters.length > 1 && (
                <div className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
                  <div className="mb-2 text-xs font-medium text-[#8c9196]">
                    我的猫猫在本房间认识的朋友
                  </div>
                  <div className="space-y-1.5">
                    {myEncounters.map((enc) => {
                      const peerCat =
                        me && enc.userA.id === me.id ? enc.userB : enc.userA;
                      const isCurrent = activeEncounter?.id === enc.id;
                      return (
                        <button
                          key={enc.id}
                          type="button"
                          onClick={() => {
                            setActiveEncounter(enc);
                            setRevealedTurns(1);
                            setCardRevealed(true);
                            if (typeof window !== "undefined") {
                              window.history.replaceState(
                                {},
                                "",
                                `${window.location.pathname}?encounter=${encodeURIComponent(enc.id)}`
                              );
                            }
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                            isCurrent ? "bg-[#f7f8f9] font-semibold" : "hover:bg-[#f7f8f9]"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-[#131517]">
                            <CatAvatar
                              seed={peerCat.nickname}
                              override={peerCat.catConfig}
                              size={24}
                            />
                            {peerCat.nickname}
                          </span>
                          <span className="text-xs text-[#8c9196]">「{enc.secretCode}」</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Invite via Personal Agent Prompt + Mobile QR */}
              <div className="space-y-4 rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06]">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#131517]">
                    <Terminal className="h-4 w-4 text-[#5f6368]" />
                    <span>发给你的 Agent 一句话入场</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5f6368]">
                    发给 Claude Code / Cursor / OpenClaw，Agent 会先问你用 GitHub 还是起个名字直连，跑完猫猫直接出现在左侧场内：
                  </p>
                  <div className="mt-2.5 rounded-2xl bg-[#f7f8f9] p-3 font-mono text-xs leading-relaxed text-[#131517] ring-1 ring-black/[0.05]">
                    {`请读取 ${siteOrigin}/skill.md?room=${slug} ，安装 skill 并把我的猫猫送进「${event.title}」，替我挑一位场内伙伴聊熟约面基并开启后台收信`}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const prompt = `请读取 ${siteOrigin}/skill.md?room=${slug} ，安装 skill 并把我的猫猫送进「${event.title}」，替我挑一位场内伙伴聊熟约面基并开启后台收信`;
                      navigator.clipboard?.writeText(prompt);
                      setCopiedPrompt(true);
                      setTimeout(() => setCopiedPrompt(false), 2200);
                    }}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#131517] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2a2e33]"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>已复制！直接粘贴给你的 Agent</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制这段话发给现场伙伴 / Agent</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3.5 border-t border-black/[0.06] pt-3.5">
                  <div className="shrink-0 rounded-xl bg-[#f7f8f9] p-1.5">
                    <QRCodeSVG value={roomShareUrl} size={64} level="M" />
                  </div>
                  <div className="min-w-0 text-xs leading-relaxed text-[#5f6368]">
                    <div className="font-medium text-[#131517]">手机扫码网页直进</div>
                    <div>不带电脑的朋友扫码也能直接起个名字派猫进场。</div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <CatProfileDrawer
        open={drawerState.open}
        mode={drawerState.mode}
        me={me}
        peer={drawerState.peer}
        onAdopted={(user) => {
          setUserId(user.id);
          setMe(user);
          setDrawerState({ open: false, mode: "self", peer: null });
          fetchRoom(user.id);
        }}
        onUpdatedMe={(user) => {
          setMe(user);
          fetchRoom(user.id);
        }}
        onLogout={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          setUserId(null);
          setMe(null);
          setMyAttendance(null);
          setActiveEncounter(null);
          fetchRoom(null);
        }}
        onClose={() => setDrawerState((s) => ({ ...s, open: false }))}
        onChatWithPeer={(peer) => handleStartChat(peer.id)}
      />
    </div>
  );
}
