"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CalendarPlus,
  Clock,
  Loader2,
  MapPin,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { Appointment, Participant } from "@/lib/types";
import { AgentPlayground, type VenueType } from "@/components/AgentPlayground";
import { CatAvatar, type CatAccessory } from "@/components/CatAvatar";
import { CatProfileDrawer } from "@/components/CatProfileDrawer";
import { downloadHubEventIcs } from "@/lib/ics";

const EVENT_PRESETS: Array<{
  slug: string;
  title: string;
  venue: string;
  venueType: VenueType;
  livePool: boolean;
  cats: Participant[];
}> = [
  {
    slug: "ship-it-sunday",
    title: "Ship it Sunday · 漕河泾压轴场",
    venue: "漕河泾 AI Hacker House",
    venueType: "hackathon",
    livePool: true,
    cats: [] as Participant[],
  },
  {
    slug: "caohejing-badminton",
    title: "漕河泾羽毛球中级双打局",
    venue: "漕河泾体育中心 4 号场",
    venueType: "sports",
    livePool: false,
    cats: [
      {
        id: "b-1",
        nickname: "阿凯",
        appearance: "羽毛球 运动 围巾",
        rawBio: "周四晚固定打两小时男双",
        fingerprint: { tags: ["羽毛球", "夜场流汗", "Go后端"], vibe: "爽快", hiddenHook: "缺个能拉高远球的搭子" },
        status: "waiting",
        isSeed: true,
        createdAt: 1,
      },
      {
        id: "b-2",
        nickname: "Kira",
        appearance: "耳机 运动",
        rawBio: "产品经理，打球不卷但认真出汗",
        fingerprint: { tags: ["中级双打", "下班放风", "听后摇"], vibe: "松弛", hiddenHook: "打完球想喝冰美式" },
        status: "waiting",
        isSeed: true,
        createdAt: 2,
      },
      {
        id: "b-3",
        nickname: "大白",
        appearance: "眼镜 代码",
        rawBio: "刚搬到漕河泾附近找固定球友",
        fingerprint: { tags: ["漕河泾", "双打搭子", "极简"], vibe: "稳健", hiddenHook: "懒得在群里凑人，让 Agent 直接约" },
        status: "waiting",
        isSeed: true,
        createdAt: 3,
      },
      {
        id: "b-4",
        nickname: "小柚",
        appearance: "围巾 运动",
        rawBio: "前端工程师，混双网前封网爱好者",
        fingerprint: { tags: ["网前封网", "快乐养生球", "徐汇"], vibe: "开朗", hiddenHook: "最怕遇上打球骂队友的卷王" },
        status: "waiting",
        isSeed: true,
        createdAt: 4,
      },
      {
        id: "b-5",
        nickname: "Leo",
        appearance: "眼镜 羽毛球",
        rawBio: "架构师，每周四雷打不动打羽毛球",
        fingerprint: { tags: ["周四固定局", "高远球", "不加班"], vibe: "自律", hiddenHook: "打完两小时刚好清空大脑" },
        status: "waiting",
        isSeed: true,
        createdAt: 5,
      },
    ],
  },
  {
    slug: "xuhui-coffee-salon",
    title: "独立咖啡馆 · 非虚构共读夜",
    venue: "徐汇襄阳南路 · 默白咖啡",
    venueType: "salon",
    livePool: false,
    cats: [
      {
        id: "c-1",
        nickname: "Sylvia",
        appearance: "咖啡 手冲",
        rawBio: "评测上海独立咖啡馆浓缩萃取",
        fingerprint: { tags: ["手冲咖啡", "非虚构阅读", "反尬聊"], vibe: "细腻", hiddenHook: "只想聊书里划线的那一段" },
        status: "waiting",
        isSeed: true,
        createdAt: 1,
      },
      {
        id: "c-2",
        nickname: "Momo",
        appearance: "读书 围巾",
        rawBio: "独立设计师，最近在读建筑史",
        fingerprint: { tags: ["安静工具", "设计审美", "慢社交"], vibe: "克制", hiddenHook: "讨厌破冰小游戏" },
        status: "waiting",
        isSeed: true,
        createdAt: 2,
      },
      {
        id: "c-3",
        nickname: "北辰",
        appearance: "眼镜 咖啡",
        rawBio: "播客听众，周末常驻徐汇",
        fingerprint: { tags: ["非虚构", "深烘美式", "独立开发"], vibe: "沉静", hiddenHook: "想听听不同行业的人怎么思考" },
        status: "waiting",
        isSeed: true,
        createdAt: 3,
      },
    ],
  },
];

function StageContent() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("event") || "ship-it-sunday";
  const [selectedSlug, setSelectedSlug] = useState(
    EVENT_PRESETS.some((e) => e.slug === initialSlug) ? initialSlug : "ship-it-sunday"
  );

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [llmMode, setLlmMode] = useState<"live" | "mock">("mock");
  const [joinUrl, setJoinUrl] = useState("https://ping.lewiszhou.dev/event/ship-it-sunday");
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [selectedCat, setSelectedCat] = useState<Participant | null>(null);
  const [myCatOverride, setMyCatOverride] = useState<{
    coatIndex?: number;
    accessory?: CatAccessory;
  }>({});

  const [matching, setMatching] = useState(false);
  const [activeAppt, setActiveAppt] = useState<Appointment | null>(null);
  const [revealedTurns, setRevealedTurns] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/stage/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setParticipants(data.participants || []);
      setAppointments(data.appointments || []);
      setLlmMode(data.llmMode || "mock");
      setActiveAppt((prev) => {
        if (!prev) return data.appointments?.[0] || null;
        return (data.appointments || []).find((a: Appointment) => a.id === prev.id) || prev;
      });
    } catch {
      // silent retry
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setJoinUrl(`${window.location.origin}/event/ship-it-sunday`);
      const savedId = localStorage.getItem("ping2045_user_id");
      if (savedId) setMyUserId(savedId);
      const savedLook = localStorage.getItem("mewt_my_cat_look");
      if (savedLook) {
        try {
          setMyCatOverride(JSON.parse(savedLook));
        } catch {
          // ignore
        }
      }
    }
    fetchState();
    const timer = setInterval(fetchState, 2500);
    return () => clearInterval(timer);
  }, [fetchState]);

  const handleUpdateMyCat = (next: { coatIndex?: number; accessory?: CatAccessory }) => {
    setMyCatOverride(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("mewt_my_cat_look", JSON.stringify(next));
    }
  };

  useEffect(() => {
    if (!activeAppt) {
      setRevealedTurns(0);
      setCardRevealed(false);
      return;
    }
    const total = activeAppt.dialogue.length;
    if (revealedTurns < total) {
      const t = setTimeout(() => setRevealedTurns((n) => n + 1), 950);
      return () => clearTimeout(t);
    } else if (!cardRevealed) {
      const t = setTimeout(() => setCardRevealed(true), 450);
      return () => clearTimeout(t);
    }
  }, [activeAppt, revealedTurns, cardRevealed]);

  const myCat =
    (myUserId && participants.find((p) => p.id === myUserId)) ||
    participants.find((p) => !p.isSeed) ||
    participants[0] ||
    null;

  const handleTriggerMatch = async () => {
    setError(null);
    setMatching(true);
    try {
      const res = await fetch("/api/stage/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: myCat?.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "暂时没找到新的空闲猫猫");
        return;
      }
      setRevealedTurns(0);
      setCardRevealed(false);
      setActiveAppt(data.appointment);
      await fetchState();
    } catch {
      setError("网络请求失败");
    } finally {
      setMatching(false);
    }
  };

  const handleReset = async () => {
    await fetch("/api/stage/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keepHumans: false }),
    });
    setActiveAppt(null);
    setRevealedTurns(0);
    setCardRevealed(false);
    setError(null);
    await fetchState();
  };

  const activePreset = EVENT_PRESETS.find((e) => e.slug === selectedSlug) || EVENT_PRESETS[0];
  const displayedCats = activePreset.livePool ? participants : activePreset.cats;
  const waitingCount = participants.filter((p) => p.status === "waiting").length;

  return (
    <div className="min-h-screen bg-[#f7f8f9] text-[#131517]">
      {/* Minimal Luma Header */}
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#5f6368] transition-colors duration-150 hover:text-[#131517]"
          >
            <ArrowLeft className="h-4 w-4" />
            返回本周相遇
          </Link>
          <span className="text-black/15">|</span>
          <span className="text-base font-semibold tracking-tight text-[#131517]">
            Mewt · 猫猫游乐场
          </span>
        </div>

        {/* Event Switcher Segmented Control */}
        <div className="inline-flex rounded-full bg-black/[0.04] p-1 text-sm">
          {EVENT_PRESETS.map((preset) => (
            <button
              key={preset.slug}
              type="button"
              onClick={() => setSelectedSlug(preset.slug)}
              className={`rounded-full px-3.5 py-1 transition-colors duration-150 ${
                selectedSlug === preset.slug
                  ? "bg-white font-medium text-[#131517] shadow-xs"
                  : "text-[#5f6368] hover:text-[#131517]"
              }`}
            >
              {preset.title.split("·")[0].trim()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-sm text-[#5f6368]">
          {myCat && (
            <button
              type="button"
              onClick={() => setSelectedCat(myCat)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-medium text-[#131517] ring-1 ring-black/[0.08] transition-colors hover:bg-black/[0.03]"
            >
              <CatAvatar seed={myCat.nickname} size={22} override={myCatOverride} />
              我的猫猫与日程
            </button>
          )}
          <span className="hidden sm:inline">{llmMode === "live" ? "实时推理" : "演示模式"}</span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[#8c9196] transition-colors duration-150 hover:text-[#131517]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 pb-16 pt-2 lg:grid-cols-12">
        {/* Left 8 Columns: The 2D Cat Playground */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#131517]">
                {activePreset.title}
              </h1>
              <p className="mt-0.5 text-sm text-[#5f6368]">
                每位参会者的 Personal Agent 根据对主人的理解生成一只猫猫，替主人先在场内散步与碰瓷。
              </p>
            </div>

            {activePreset.livePool && (
              <button
                type="button"
                disabled={matching || waitingCount < 1}
                onClick={handleTriggerMatch}
                className="inline-flex items-center gap-2 rounded-full bg-[#131517] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-transform duration-150 hover:bg-[#2a2e33] active:scale-[0.98] disabled:opacity-40"
              >
                {matching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {myCat ? `让 ${myCat.nickname} 的猫猫去交朋友` : "让我的猫猫去交朋友"}
              </button>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 ring-1 ring-red-200">
              {error}
            </div>
          )}

          <AgentPlayground
            participants={displayedCats}
            activeAppt={activePreset.livePool ? activeAppt : null}
            revealedTurns={activePreset.livePool ? revealedTurns : 0}
            venueLabel={activePreset.venue}
            venueType={activePreset.venueType}
            myUserId={myCat?.id || null}
            myCatOverride={myCatOverride}
            onSelectCat={(cat) => setSelectedCat(cat)}
          />
        </section>

        {/* Right 4 Columns: Clean White Appointment Card + Scan to Spawn Your Cat */}
        <aside className="space-y-5 lg:col-span-4">
          {activePreset.livePool && activeAppt && cardRevealed ? (
            <div className="rounded-3xl bg-white p-6 shadow-[0_1px_3px_rgba(19,21,23,0.04),0_16px_40px_-16px_rgba(19,21,23,0.12)] ring-1 ring-black/[0.06]">
              <div className="text-sm font-medium text-amber-700">你的猫猫刚交到一位好朋友</div>

              <div className="mt-4 flex items-center justify-center gap-4 rounded-2xl bg-[#f7f8f9] py-4">
                <div className="flex flex-col items-center">
                  <CatAvatar seed={activeAppt.userANickname} traits={activeAppt.userAAppearance} size={52} />
                  <span className="mt-1 text-sm font-semibold text-[#131517]">
                    {activeAppt.userANickname}
                  </span>
                </div>
                <span className="text-sm text-[#8c9196]">×</span>
                <div className="flex flex-col items-center">
                  <CatAvatar seed={activeAppt.userBNickname} traits={activeAppt.userBAppearance} size={52} />
                  <span className="mt-1 text-sm font-semibold text-[#131517]">
                    {activeAppt.userBNickname}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-sm text-[#5f6368]">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#8c9196]" />
                  <span>{activeAppt.meetingTime}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#8c9196]" />
                  <span>{activeAppt.meetingSpot}</span>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#131517]">
                {activeAppt.resonanceReason}
              </p>

              <div className="mt-4 rounded-2xl bg-[#f7f8f9] p-3.5 text-sm text-[#5f6368]">
                <span className="font-medium text-[#131517]">破冰第一句：</span>
                {activeAppt.icebreaker}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3.5 text-sm">
                <span className={activeAppt.statusA === "accepted" ? "text-emerald-700 font-medium" : "text-[#8c9196]"}>
                  {activeAppt.userANickname}：{activeAppt.statusA === "accepted" ? "已赴约 ✓" : "等待点头"}
                </span>
                <span className={activeAppt.statusB === "accepted" ? "text-emerald-700 font-medium" : "text-[#8c9196]"}>
                  {activeAppt.userBNickname}：{activeAppt.statusB === "accepted" ? "已赴约 ✓" : "等待点头"}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  downloadHubEventIcs({
                    title: `和 ${activeAppt.userBNickname}（猫猫好朋友的家长）见面`,
                    startIso: "20261206T204500",
                    location: activeAppt.meetingSpot,
                    whyMatch: activeAppt.resonanceReason,
                    source: "Mewt 喵遇",
                  })
                }
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#131517] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#2a2e33]"
              >
                <CalendarPlus className="h-4 w-4" />
                去见见 TA 的家长（写入日历）
              </button>
            </div>
          ) : (
            <div className="rounded-3xl bg-white p-6 text-center shadow-[0_1px_3px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06]">
              <div className="mx-auto flex justify-center">
                <CatAvatar seed={myCat?.nickname || activePreset.slug} traits="coffee 眼镜" size={56} />
              </div>
              <h2 className="mt-3 text-base font-semibold text-[#131517]">
                {activePreset.livePool
                  ? `看看 ${myCat?.nickname || "你"} 的猫猫会和谁玩到一起`
                  : "本场活动的猫猫已就位"}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5f6368]">
                {activePreset.livePool
                  ? "点击上方按钮，让你的猫猫主动去场地里找一位最同频的新朋友，聊完给你带回一张赴约卡。"
                  : "切换到 Ship it Sunday 可以让你的猫猫在场地里实时交朋友。"}
              </p>
            </div>
          )}

          {/* Clean QR Card for Live Audience */}
          <div className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-[0_1px_3px_rgba(19,21,23,0.04)] ring-1 ring-black/[0.06]">
            <div className="shrink-0 rounded-xl bg-[#f7f8f9] p-2">
              <QRCodeSVG value={joinUrl} size={84} level="M" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#131517]">扫码派出你的猫猫</div>
              <p className="mt-1 text-xs leading-relaxed text-[#5f6368]">
                15 秒填两句，你的猫猫立刻出现在左侧游乐场里。
              </p>
              <Link
                href="/skill.md"
                target="_blank"
                className="mt-1.5 inline-block text-xs font-medium text-[#131517] underline underline-offset-4 hover:opacity-70"
              >
                或把 /skill.md 丢给你的 Agent
              </Link>
            </div>
          </div>

          {appointments.length > 1 && activePreset.livePool && (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
              <div className="mb-2 text-xs font-medium text-[#8c9196]">本场已成约</div>
              <div className="space-y-1.5">
                {appointments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setActiveAppt(a);
                      setRevealedTurns(a.dialogue.length);
                      setCardRevealed(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-[#f7f8f9]"
                  >
                    <span className="font-medium text-[#131517]">
                      {a.userANickname} × {a.userBNickname}
                    </span>
                    <span className="text-xs text-[#8c9196]">
                      {a.statusA === "accepted" && a.statusB === "accepted" ? "已双向赴约" : "待确认"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Multi-Tenant Cat Profile, Customization & Schedule Drawer */}
      <CatProfileDrawer
        participant={selectedCat}
        isMe={Boolean(selectedCat && myCat && selectedCat.id === myCat.id)}
        myCatOverride={myCatOverride}
        onUpdateMyCat={handleUpdateMyCat}
        onClose={() => setSelectedCat(null)}
        onSwitchEvent={(slug) => {
          if (EVENT_PRESETS.some((e) => e.slug === slug)) {
            setSelectedSlug(slug);
          }
        }}
        onChatWithPeer={activePreset.livePool ? handleTriggerMatch : undefined}
      />
    </div>
  );
}

export default function StagePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8f9]">
          <Loader2 className="h-5 w-5 animate-spin text-[#5f6368]" />
        </div>
      }
    >
      <StageContent />
    </Suspense>
  );
}
