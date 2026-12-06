import { getCloudflareContext } from "@opennextjs/cloudflare";
import { generateId } from "./store";
import type {
  AttendanceState,
  CatConfig,
  EncounterNote,
  EventSource,
  VenueType,
  WorldAttendance,
  WorldEncounter,
  WorldEvent,
  WorldEventView,
  WorldUser,
  WorldUserProfile,
} from "./world-types";
import type { DialogueTurn, Fingerprint } from "./types";

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

function buildSeedEvents(): WorldEvent[] {
  const now = Date.now();
  return [
    {
      id: "evt_ship_it_sunday",
      slug: "ship-it-sunday",
      source: "luma",
      title: "Ship it Sunday · 漕河泾压轴场",
      lens: "hackathon",
      venueType: "hackathon",
      timeLabel: "今天 12:00 - 20:45",
      startIso: "20261206T204500",
      location: "漕河泾 AI Hacker House",
      district: "漕河泾",
      costCny: 0,
      spotsLeft: 6,
      coverUrl: "/events/hackathon.jpg",
      summary: "开发者、设计师与产品人在木桌前手搓原型，猫猫们正替各自的主人寻找同频搭子。",
      tags: ["Agent社交", "手搓原型", "独立开发", "漕河泾"],
      createdAt: now - 40000,
    },
    {
      id: "evt_badminton_chj",
      slug: "caohejing-badminton",
      source: "quyundong",
      title: "漕河泾 4 号场 · 羽毛球双打局",
      lens: "sports",
      venueType: "sports",
      timeLabel: "周四 20:00 - 22:00",
      startIso: "20261210T200000",
      location: "漕河泾开发区体育中心 4 号场",
      district: "漕河泾",
      costCny: 45,
      spotsLeft: 2,
      coverUrl: "/events/badminton.jpg",
      summary: "不卷输赢、认真出汗的夜场双打局，AA 场费含球 ¥45，打完顺路喝冰美式。",
      tags: ["羽毛球", "夜场流汗", "漕河泾", "中级双打"],
      createdAt: now - 30000,
    },
    {
      id: "evt_coffee_salon",
      slug: "xuhui-coffee-salon",
      source: "host_direct",
      title: "默白独立咖啡馆 · 非虚构共读夜",
      lens: "salon",
      venueType: "salon",
      timeLabel: "周五 19:30 - 21:30",
      startIso: "20261211T193000",
      location: "徐汇襄阳南路 · 默白咖啡",
      district: "徐汇",
      costCny: 0,
      spotsLeft: 3,
      coverUrl: "/events/coffee.jpg",
      summary: "免去自我介绍，每只猫猫只带主人最近在书里划线的一句话来交换一杯手冲。",
      tags: ["非虚构阅读", "手冲咖啡", "反尬聊", "慢社交"],
      createdAt: now - 20000,
    },
    {
      id: "evt_film_walk",
      slug: "anfu-film-walk",
      source: "community_crawl",
      title: "安福路梧桐街角 · 胶片扫街小队",
      lens: "photo",
      venueType: "photo",
      timeLabel: "周六 14:00 - 17:00",
      startIso: "20261212T140000",
      location: "安福路话剧中心街角集合",
      district: "静安/徐汇",
      costCny: 0,
      spotsLeft: 4,
      coverUrl: "/events/filmwalk.jpg",
      summary: "背上 35mm 胶片机或手机漫步五公里梧桐树影，拍完找家街边小店看片。",
      tags: ["胶片摄影", "Citywalk", "周末放风"],
      createdAt: now - 10000,
    },
  ];
}

function buildSeedUsers(): WorldUser[] {
  const now = Date.now();
  return [
    {
      id: "seed_lin",
      nickname: "林屿",
      catConfig: { coatIndex: 1, accessory: "camera", spotTrait: "靠窗长桌最左侧 · 黑色冲锋衣配银色胶片机" },
      githubUsername: "linyu-local",
      sourceUrl: "https://github.com/linyu-local",
      repos: ["local-mem-cli", "dotfiles", "film-grain-shader"],
      rawBio: "刚裸辞写一个本地优先的个人记忆 CLI，讨厌臃肿 Web 应用，周末背胶片机扫街。",
      fingerprint: {
        tags: ["反臃肿UI洁癖", "Local-First信徒", "35mm胶片控"],
        vibe: "追求极简秩序的冷静实用主义者",
        hiddenHook: "对一切强制注册和多余弹窗有生理性厌恶，偏爱命令行与机械快门的确定性。",
      },
      homeDistrict: "漕河泾",
      autoBookMaxCny: 0,
      isSeed: true,
      lastSeenAt: now - 5000,
      createdAt: now - 80000,
    },
    {
      id: "seed_momo",
      nickname: "Momo",
      catConfig: { coatIndex: 2, accessory: "scarf", spotTrait: "咖啡吧台高脚凳 · 米白针织衫戴细框眼镜" },
      repos: ["quiet-ui", "bauhaus-notes"],
      rawBio: "交互设计师转独立开发，觉得聊天框是最懒惰的产品形态，喜欢安静的工具和建筑史。",
      fingerprint: {
        tags: ["反对话框设计", "安静工具主义", "设计转全栈"],
        vibe: "审美挑剔但极其克制的体验派",
        hiddenHook: "坚信最好的 AI 产品应该像空气一样隐身，而不是天天弹气泡寒暄。",
      },
      homeDistrict: "徐汇",
      autoBookMaxCny: 0,
      isSeed: true,
      lastSeenAt: now - 6000,
      createdAt: now - 70000,
    },
    {
      id: "seed_kai",
      nickname: "阿凯 Kai",
      catConfig: { coatIndex: 0, accessory: "headphones", spotTrait: "右排协作桌中段 · 深灰连帽卫衣挂头戴耳机" },
      githubUsername: "kai-goroutine",
      sourceUrl: "https://github.com/kai-goroutine",
      repos: ["agent-cron", "badminton-bot", "go-raft-lite"],
      rawBio: "写了五年 Go 后端，用 Personal Agent 自动帮自己抢漕河泾羽毛球场和筛选周末活动。",
      fingerprint: {
        tags: ["Go并发控", "外包生活给Agent", "中级男双搭子"],
        vibe: "爱折腾自动化脚本的冷幽默工程师",
        hiddenHook: "自己懒得在群里凑人，但只要猫猫帮他定好球场时间就会准时出现。",
      },
      homeDistrict: "漕河泾",
      autoBookMaxCny: 50,
      isSeed: true,
      lastSeenAt: now - 4000,
      createdAt: now - 60000,
    },
    {
      id: "seed_sylvia",
      nickname: "Sylvia",
      catConfig: { coatIndex: 3, accessory: "coffee" },
      repos: ["craft-pm-playbook"],
      rawBio: "研究怎么让产品人找回手搓原型的快乐，业余在徐汇与漕河泾评测独立咖啡馆手冲。",
      fingerprint: {
        tags: ["手搓原型复兴", "手冲咖啡评委", "反PPT叙事"],
        vibe: "敏锐接地气、讨厌空谈方法论的行动派",
        hiddenHook: "听不下去超过三页的宏大愿景，但愿意为了一个惊艳的小交互聊一整晚。",
      },
      homeDistrict: "漕河泾",
      autoBookMaxCny: 0,
      isSeed: true,
      lastSeenAt: now - 3000,
      createdAt: now - 50000,
    },
    {
      id: "seed_zero",
      nickname: "Zero",
      catConfig: { coatIndex: 5, accessory: "glasses" },
      githubUsername: "zero-multiagent",
      sourceUrl: "https://github.com/zero-multiagent",
      repos: ["agent-town", "debate-arena"],
      rawBio: "在搞多 Agent 社会模拟，社恐到害怕自我介绍，周四晚也会去打养生羽毛球清空大脑。",
      fingerprint: {
        tags: ["多Agent社会模拟", "反无效寒暄", "快乐养生球"],
        vibe: "热衷社会学实验的冷面极客",
        hiddenHook: "极度享受观察两只 AI 猫猫替自己破冰的松弛感。",
      },
      homeDistrict: "漕河泾",
      autoBookMaxCny: 50,
      isSeed: true,
      lastSeenAt: now - 2000,
      createdAt: now - 40000,
    },
    {
      id: "seed_kira",
      nickname: "Kira",
      catConfig: { coatIndex: 4, accessory: "headphones" },
      repos: [],
      rawBio: "独立产品设计师，打羽毛球网前封网积极分子，周末喜欢带理光 GR 扫街和听后摇。",
      fingerprint: {
        tags: ["网前封网", "理光GR街拍", "后摇重度听众"],
        vibe: "松弛又有节奏感的视觉动物",
        hiddenHook: "打完球必须喝一杯少冰美式，最怕遇到打球摔拍子的卷王。",
      },
      homeDistrict: "徐汇",
      autoBookMaxCny: 60,
      isSeed: true,
      lastSeenAt: now - 7000,
      createdAt: now - 35000,
    },
    {
      id: "seed_dabai",
      nickname: "大白",
      catConfig: { coatIndex: 2, accessory: "glasses" },
      repos: ["rust-audio-dsp"],
      rawBio: "刚搬到漕河泾附近的音视频工程师，想找每周四晚固定出汗的双打球友。",
      fingerprint: {
        tags: ["Rust音视频", "高远球稳健派", "漕河泾新邻居"],
        vibe: "温和靠谱的慢热型工程师",
        hiddenHook: "搬来两个月还没认全周边好吃的夜宵店。",
      },
      homeDistrict: "漕河泾",
      autoBookMaxCny: 60,
      isSeed: true,
      lastSeenAt: now - 8000,
      createdAt: now - 30000,
    },
    {
      id: "seed_beichen",
      nickname: "北辰",
      catConfig: { coatIndex: 1, accessory: "coffee" },
      repos: ["longform-reader"],
      rawBio: "非虚构写作与播客爱好者，周五晚上喜欢泡在安静的小咖啡馆看书。",
      fingerprint: {
        tags: ["非虚构长文", "深烘手冲党", "播客剪辑师"],
        vibe: "善于倾听、提问比回答更精准的慢热派",
        hiddenHook: "包里永远揣着一本折了角的纸质书。",
      },
      homeDistrict: "徐汇",
      autoBookMaxCny: 0,
      isSeed: true,
      lastSeenAt: now - 9000,
      createdAt: now - 25000,
    },
  ];
}

function buildSeedAttendances(): WorldAttendance[] {
  const now = Date.now();
  const pairs: Array<[string, string]> = [
    // Ship it Sunday (5 cats coding)
    ["evt_ship_it_sunday", "seed_lin"],
    ["evt_ship_it_sunday", "seed_momo"],
    ["evt_ship_it_sunday", "seed_kai"],
    ["evt_ship_it_sunday", "seed_sylvia"],
    ["evt_ship_it_sunday", "seed_zero"],
    // Badminton Court (4 cats playing doubles)
    ["evt_badminton_chj", "seed_kai"],
    ["evt_badminton_chj", "seed_kira"],
    ["evt_badminton_chj", "seed_dabai"],
    ["evt_badminton_chj", "seed_zero"],
    // Coffee Salon (4 cats reading)
    ["evt_coffee_salon", "seed_sylvia"],
    ["evt_coffee_salon", "seed_momo"],
    ["evt_coffee_salon", "seed_beichen"],
    ["evt_coffee_salon", "seed_lin"],
    // Anfu Film Walk (3 cats with cameras)
    ["evt_film_walk", "seed_lin"],
    ["evt_film_walk", "seed_momo"],
    ["evt_film_walk", "seed_kira"],
  ];

  return pairs.map(([eventId, userId], idx) => ({
    id: `att_seed_${idx + 1}`,
    eventId,
    userId,
    state: "joined",
    autonomyLevel: "L1",
    matchScore: 92,
    whyMatch: "兴趣与常驻片区高度契合",
    agentNote: "猫猫已提前入场",
    createdAt: now - 20000 + idx * 100,
    updatedAt: now - 20000 + idx * 100,
  }));
}

interface RawEncounterRow {
  id: string;
  eventId: string;
  userAId: string;
  userBId: string;
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  meetingTime: string;
  meetingSpot: string;
  secretCode: string;
  createdAt: number;
}

interface WorldMemStore {
  users: WorldUser[];
  events: WorldEvent[];
  attendances: WorldAttendance[];
  encounters: RawEncounterRow[];
  notes: EncounterNote[];
  webhooks: Map<string, string>;
}

const globalForWorld = globalThis as unknown as {
  __mewtWorldMem?: WorldMemStore;
  __mewtWorldD1Seeded?: boolean;
  __mewtAuthHandoffs?: Map<string, { userId: string; createdAt: number }>;
};

function getMemWorld(): WorldMemStore {
  if (!globalForWorld.__mewtWorldMem) {
    globalForWorld.__mewtWorldMem = {
      users: buildSeedUsers(),
      events: buildSeedEvents(),
      attendances: buildSeedAttendances(),
      encounters: [],
      notes: [],
      webhooks: new Map(),
    };
  }
  return globalForWorld.__mewtWorldMem;
}

async function getD1(): Promise<D1DatabaseLike | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    const db = env?.DB as D1DatabaseLike | undefined;
    if (!db) return null;

    if (!globalForWorld.__mewtWorldD1Seeded) {
      const evtCnt = await db
        .prepare("SELECT COUNT(*) as cnt FROM world_events")
        .first<{ cnt: number }>();
      if (!evtCnt || Number(evtCnt.cnt) === 0) {
        await seedWorldIntoD1(db);
      }
      globalForWorld.__mewtWorldD1Seeded = true;
    }
    return db;
  } catch {
    return null;
  }
}

async function seedWorldIntoD1(db: D1DatabaseLike) {
  const users = buildSeedUsers();
  const events = buildSeedEvents();
  const attendances = buildSeedAttendances();

  await db.batch([
    ...users.map((u) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO world_users
           (id, nickname, cat_config_json, github_username, source_url, repos_json, raw_bio, fingerprint_json, home_district, auto_book_max_cny, is_seed, last_seen_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          u.id,
          u.nickname,
          JSON.stringify(u.catConfig),
          u.githubUsername || null,
          u.sourceUrl || null,
          JSON.stringify(u.repos),
          u.rawBio,
          JSON.stringify(u.fingerprint),
          u.homeDistrict,
          u.autoBookMaxCny,
          u.isSeed ? 1 : 0,
          u.lastSeenAt,
          u.createdAt
        )
    ),
    ...events.map((e) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO world_events
           (id, slug, source, title, lens, venue_type, time_label, start_iso, location, district, cost_cny, spots_left, cover_url, summary, tags_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          e.id,
          e.slug,
          e.source,
          e.title,
          e.lens,
          e.venueType,
          e.timeLabel,
          e.startIso,
          e.location,
          e.district,
          e.costCny,
          e.spotsLeft,
          e.coverUrl,
          e.summary,
          JSON.stringify(e.tags),
          e.createdAt
        )
    ),
    ...attendances.map((a) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO world_attendances
           (id, event_id, user_id, state, autonomy_level, match_score, why_match, agent_note, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          a.id,
          a.eventId,
          a.userId,
          a.state,
          a.autonomyLevel || null,
          a.matchScore,
          a.whyMatch,
          a.agentNote,
          a.createdAt,
          a.updatedAt
        )
    ),
  ]);
}

function rowToUser(r: Record<string, unknown>): WorldUser {
  return {
    id: String(r.id),
    nickname: String(r.nickname),
    catConfig: JSON.parse(String(r.cat_config_json || "{}")) as CatConfig,
    githubUsername: r.github_username ? String(r.github_username) : undefined,
    sourceUrl: r.source_url ? String(r.source_url) : undefined,
    repos: JSON.parse(String(r.repos_json || "[]")) as string[],
    rawBio: String(r.raw_bio || ""),
    fingerprint: JSON.parse(String(r.fingerprint_json)) as Fingerprint,
    homeDistrict: String(r.home_district || "漕河泾"),
    autoBookMaxCny: Number(r.auto_book_max_cny || 0),
    isSeed: Number(r.is_seed) === 1,
    lastSeenAt: Number(r.last_seen_at),
    createdAt: Number(r.created_at),
  };
}

function rowToEvent(r: Record<string, unknown>): WorldEvent {
  return {
    id: String(r.id),
    slug: String(r.slug),
    source: String(r.source) as EventSource,
    title: String(r.title),
    lens: String(r.lens),
    venueType: String(r.venue_type) as VenueType,
    timeLabel: String(r.time_label),
    startIso: String(r.start_iso),
    location: String(r.location),
    district: String(r.district),
    costCny: Number(r.cost_cny || 0),
    spotsLeft: Number(r.spots_left || 4),
    coverUrl: String(r.cover_url),
    summary: String(r.summary || ""),
    tags: JSON.parse(String(r.tags_json || "[]")) as string[],
    createdAt: Number(r.created_at),
  };
}

function rowToAttendance(r: Record<string, unknown>): WorldAttendance {
  return {
    id: String(r.id),
    eventId: String(r.event_id),
    userId: String(r.user_id),
    state: String(r.state) as AttendanceState,
    autonomyLevel: r.autonomy_level ? (String(r.autonomy_level) as "L1" | "L2" | "L3") : undefined,
    matchScore: Number(r.match_score || 85),
    whyMatch: String(r.why_match || ""),
    agentNote: String(r.agent_note || ""),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

async function loadAllCoreData(): Promise<{
  users: WorldUser[];
  events: WorldEvent[];
  attendances: WorldAttendance[];
}> {
  const db = await getD1();
  if (!db) {
    const mem = getMemWorld();
    return { users: mem.users, events: mem.events, attendances: mem.attendances };
  }

  const [uRes, eRes, aRes] = await Promise.all([
    db.prepare("SELECT * FROM world_users ORDER BY is_seed ASC, created_at DESC").all(),
    db.prepare("SELECT * FROM world_events ORDER BY created_at DESC").all(),
    db.prepare("SELECT * FROM world_attendances ORDER BY updated_at DESC").all(),
  ]);

  return {
    users: (uRes.results || []).map(rowToUser),
    events: (eRes.results || []).map(rowToEvent),
    attendances: (aRes.results || []).map(rowToAttendance),
  };
}

export function buildUserProfile(
  user: WorldUser,
  events: WorldEvent[],
  attendances: WorldAttendance[]
): WorldUserProfile {
  const eventMap = new Map(events.map((e) => [e.id, e]));
  const joinedEvents = attendances
    .filter((a) => a.userId === user.id && a.state === "joined")
    .map((a) => eventMap.get(a.eventId))
    .filter((e): e is WorldEvent => Boolean(e))
    .map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      venueType: e.venueType,
      timeLabel: e.timeLabel,
      location: e.location,
    }));

  return { ...user, joinedEvents };
}

/**
 * Fetch complete neighborhood map state strictly scoped to the optional logged-in userId.
 * Anonymous visitors (no userId) never see any other user's private proposals!
 */
export async function getWorldMapState(userId?: string | null): Promise<{
  events: WorldEventView[];
  me: WorldUserProfile | null;
}> {
  const { users, events, attendances } = await loadAllCoreData();
  const userMap = new Map(users.map((u) => [u.id, u]));

  const meUser = userId ? userMap.get(userId) || null : null;
  const me = meUser ? buildUserProfile(meUser, events, attendances) : null;

  const eventViews: WorldEventView[] = events.map((evt) => {
    const joinedCats = attendances
      .filter((a) => a.eventId === evt.id && a.state === "joined")
      .map((a) => userMap.get(a.userId))
      .filter((u): u is WorldUser => Boolean(u));

    const myAttendance = meUser
      ? attendances.find((a) => a.eventId === evt.id && a.userId === meUser.id) || null
      : null;

    return {
      ...evt,
      joinedCats,
      myAttendance,
    };
  });

  return { events: eventViews, me };
}

/**
 * Create or update a real multi-tenant user (via GitHub or bio) in D1.
 */
export async function upsertWorldUser(input: {
  id: string;
  nickname: string;
  catConfig?: CatConfig;
  githubUsername?: string;
  sourceUrl?: string;
  repos?: string[];
  rawBio: string;
  fingerprint: Fingerprint;
  homeDistrict?: string;
  autoBookMaxCny?: number;
}): Promise<WorldUserProfile> {
  const now = Date.now();
  const db = await getD1();

  if (!db) {
    const mem = getMemWorld();
    const existing = mem.users.find((u) => u.id === input.id);
    const user: WorldUser = {
      id: input.id,
      nickname: input.nickname,
      catConfig: input.catConfig ?? existing?.catConfig ?? {},
      githubUsername: input.githubUsername ?? existing?.githubUsername,
      sourceUrl: input.sourceUrl ?? existing?.sourceUrl,
      repos: input.repos ?? existing?.repos ?? [],
      rawBio: input.rawBio,
      fingerprint: input.fingerprint,
      homeDistrict: input.homeDistrict ?? existing?.homeDistrict ?? "漕河泾",
      autoBookMaxCny: input.autoBookMaxCny ?? existing?.autoBookMaxCny ?? 0,
      isSeed: false,
      lastSeenAt: now,
      createdAt: existing?.createdAt ?? now,
    };
    if (existing) {
      Object.assign(existing, user);
    } else {
      mem.users.unshift(user);
    }
    return buildUserProfile(user, mem.events, mem.attendances);
  }

  const existingRow = await db
    .prepare("SELECT * FROM world_users WHERE id = ?")
    .bind(input.id)
    .first();
  const existing = existingRow ? rowToUser(existingRow) : null;

  const mergedCatConfig = input.catConfig ?? existing?.catConfig ?? {};
  const mergedRepos = input.repos ?? existing?.repos ?? [];
  const homeDistrict = input.homeDistrict ?? existing?.homeDistrict ?? "漕河泾";
  const autoBookMaxCny = input.autoBookMaxCny ?? existing?.autoBookMaxCny ?? 0;

  await db
    .prepare(
      `INSERT INTO world_users
       (id, nickname, cat_config_json, github_username, source_url, repos_json, raw_bio, fingerprint_json, home_district, auto_book_max_cny, is_seed, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         nickname = excluded.nickname,
         cat_config_json = excluded.cat_config_json,
         github_username = excluded.github_username,
         source_url = excluded.source_url,
         repos_json = excluded.repos_json,
         raw_bio = excluded.raw_bio,
         fingerprint_json = excluded.fingerprint_json,
         home_district = excluded.home_district,
         auto_book_max_cny = excluded.auto_book_max_cny,
         last_seen_at = excluded.last_seen_at`
    )
    .bind(
      input.id,
      input.nickname,
      JSON.stringify(mergedCatConfig),
      input.githubUsername ?? existing?.githubUsername ?? null,
      input.sourceUrl ?? existing?.sourceUrl ?? null,
      JSON.stringify(mergedRepos),
      input.rawBio,
      JSON.stringify(input.fingerprint),
      homeDistrict,
      autoBookMaxCny,
      now,
      existing?.createdAt ?? now
    )
    .run();

  const { users, events, attendances } = await loadAllCoreData();
  const fresh = users.find((u) => u.id === input.id)!;
  return buildUserProfile(fresh, events, attendances);
}

/**
 * Persist cat customization (coatIndex & accessory) or nickname in D1 so all other tenants see it!
 */
export async function updateWorldUserCustomization(
  userId: string,
  patch: { catConfig?: CatConfig; nickname?: string }
): Promise<WorldUserProfile | null> {
  const { users, events, attendances } = await loadAllCoreData();
  const target = users.find((u) => u.id === userId);
  if (!target) return null;

  const nextCatConfig = patch.catConfig ? { ...target.catConfig, ...patch.catConfig } : target.catConfig;
  const nextNickname = patch.nickname?.trim() || target.nickname;

  const db = await getD1();
  if (!db) {
    target.catConfig = nextCatConfig;
    target.nickname = nextNickname;
    return buildUserProfile(target, events, attendances);
  }

  await db
    .prepare("UPDATE world_users SET cat_config_json = ?, nickname = ?, last_seen_at = ? WHERE id = ?")
    .bind(JSON.stringify(nextCatConfig), nextNickname, Date.now(), userId)
    .run();

  target.catConfig = nextCatConfig;
  target.nickname = nextNickname;
  return buildUserProfile(target, events, attendances);
}

/**
 * Upsert a single user's attendance state in a specific room.
 */
export async function setRoomAttendance(params: {
  eventId: string;
  userId: string;
  state: AttendanceState;
  autonomyLevel?: "L1" | "L2" | "L3";
  matchScore?: number;
  whyMatch?: string;
  agentNote?: string;
}): Promise<WorldAttendance> {
  const now = Date.now();
  const att: WorldAttendance = {
    id: generateId("att"),
    eventId: params.eventId,
    userId: params.userId,
    state: params.state,
    autonomyLevel: params.autonomyLevel,
    matchScore: params.matchScore ?? 90,
    whyMatch: params.whyMatch ?? "你的猫猫觉得这里的气场很适合你",
    agentNote: params.agentNote ?? "",
    createdAt: now,
    updatedAt: now,
  };

  const db = await getD1();
  if (!db) {
    const mem = getMemWorld();
    const idx = mem.attendances.findIndex(
      (a) => a.eventId === params.eventId && a.userId === params.userId
    );
    if (idx >= 0) {
      mem.attendances[idx] = { ...mem.attendances[idx], ...att, id: mem.attendances[idx].id };
      return mem.attendances[idx];
    }
    mem.attendances.unshift(att);
    return att;
  }

  await db
    .prepare(
      `INSERT INTO world_attendances
       (id, event_id, user_id, state, autonomy_level, match_score, why_match, agent_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(event_id, user_id) DO UPDATE SET
         state = excluded.state,
         autonomy_level = COALESCE(excluded.autonomy_level, world_attendances.autonomy_level),
         match_score = excluded.match_score,
         why_match = CASE WHEN excluded.why_match != '' THEN excluded.why_match ELSE world_attendances.why_match END,
         agent_note = CASE WHEN excluded.agent_note != '' THEN excluded.agent_note ELSE world_attendances.agent_note END,
         updated_at = excluded.updated_at`
    )
    .bind(
      att.id,
      att.eventId,
      att.userId,
      att.state,
      att.autonomyLevel || null,
      att.matchScore,
      att.whyMatch,
      att.agentNote,
      att.createdAt,
      att.updatedAt
    )
    .run();

  return att;
}

/**
 * Let a specific user's cat roam all neighborhood rooms and decide L1 (auto-join) / L2 (doorway ask) / L3 (skip).
 */
export async function roamNeighborhoodForUser(userId: string): Promise<WorldAttendance[]> {
  const { users, events, attendances } = await loadAllCoreData();
  const user = users.find((u) => u.id === userId);
  if (!user) return [];

  const results: WorldAttendance[] = [];
  for (const evt of events) {
    const existing = attendances.find((a) => a.eventId === evt.id && a.userId === userId);
    if (existing && (existing.state === "joined" || existing.state === "declined")) {
      results.push(existing);
      continue;
    }

    // Simulated local calendar privacy gate: Saturday afternoon has personal conflict -> L3 skip
    if (evt.timeLabel.includes("周六")) {
      const skipped = await setRoomAttendance({
        eventId: evt.id,
        userId,
        state: "skipped_l3",
        autonomyLevel: "L3",
        matchScore: 68,
        whyMatch: "周六下午本地日历已有安排",
        agentNote: "本地日历检测到周六下午撞期，猫猫已替你静默跳过。",
      });
      results.push(skipped);
      continue;
    }

    const inHomeDistrict =
      evt.district.includes(user.homeDistrict) || user.homeDistrict.includes(evt.district);
    const score = inHomeDistrict ? 94 : 86;
    const why = inHomeDistrict
      ? `就在${user.homeDistrict}，场内有 ${evt.tags.slice(0, 2).join("、")} 同频猫猫`
      : `气场安静对味（${evt.tags.slice(0, 2).join(" / ")}）`;

    if (evt.costCny <= user.autoBookMaxCny) {
      const joined = await setRoomAttendance({
        eventId: evt.id,
        userId,
        state: "joined",
        autonomyLevel: "L1",
        matchScore: score,
        whyMatch: why,
        agentNote: "免费且本地日历空闲，猫猫已直接进场替你占位。",
      });
      results.push(joined);
    } else {
      const proposed = await setRoomAttendance({
        eventId: evt.id,
        userId,
        state: "proposed_l2",
        autonomyLevel: "L2",
        matchScore: score,
        whyMatch: why,
        agentNote: `周四晚空闲，需 AA ¥${evt.costCny}，猫猫在球场门口等你点头。`,
      });
      results.push(proposed);
    }
  }

  return results;
}

/**
 * Get full single-room detail by slug, including every joined cat's cross-room schedule and room encounters.
 */
export async function getRoomDetailBySlug(
  slug: string,
  viewerUserId?: string | null
): Promise<{
  event: WorldEvent;
  cats: WorldUserProfile[];
  myAttendance: WorldAttendance | null;
  me: WorldUserProfile | null;
  encounters: WorldEncounter[];
} | null> {
  const { users, events, attendances } = await loadAllCoreData();
  const event = events.find((e) => e.slug === slug);
  if (!event) return null;

  const userMap = new Map(users.map((u) => [u.id, u]));
  const joinedCats = attendances
    .filter((a) => a.eventId === event.id && a.state === "joined")
    .map((a) => userMap.get(a.userId))
    .filter((u): u is WorldUser => Boolean(u))
    .sort((a, b) => {
      if (a.isSeed !== b.isSeed) return a.isSeed ? 1 : -1;
      return b.lastSeenAt - a.lastSeenAt;
    })
    .map((u) => buildUserProfile(u, events, attendances));

  const meUser = viewerUserId ? userMap.get(viewerUserId) || null : null;
  const me = meUser ? buildUserProfile(meUser, events, attendances) : null;
  const myAttendance = meUser
    ? attendances.find((a) => a.eventId === event.id && a.userId === meUser.id) || null
    : null;

  // Load encounters & cat messenger notes for this room
  let rawEncounters: RawEncounterRow[] = [];
  let roomNotes: EncounterNote[] = [];
  const db = await getD1();
  if (!db) {
    const mem = getMemWorld();
    rawEncounters = mem.encounters.filter((e) => e.eventId === event.id);
    roomNotes = mem.notes.filter((n) => n.eventSlug === event.slug);
  } else {
    await ensureMessagingTables(db);
    const [res, notesRes] = await Promise.all([
      db
        .prepare(
          "SELECT * FROM world_encounters WHERE event_id = ? ORDER BY created_at DESC LIMIT 20"
        )
        .bind(event.id)
        .all(),
      db
        .prepare(
          "SELECT * FROM world_encounter_notes WHERE event_slug = ? ORDER BY created_at ASC"
        )
        .bind(event.slug)
        .all(),
    ]);
    rawEncounters = (res.results || []).map((r) => ({
      id: String(r.id),
      eventId: String(r.event_id),
      userAId: String(r.user_a_id),
      userBId: String(r.user_b_id),
      dialogue: JSON.parse(String(r.dialogue_json || "[]")) as DialogueTurn[],
      resonanceReason: String(r.resonance_reason || ""),
      icebreaker: String(r.icebreaker || ""),
      meetingTime: String(r.meeting_time || ""),
      meetingSpot: String(r.meeting_spot || ""),
      secretCode: String(r.secret_code || ""),
      createdAt: Number(r.created_at),
    }));
    roomNotes = (notesRes.results || []).map((n) => ({
      id: String(n.id),
      encounterId: String(n.encounter_id),
      senderId: String(n.sender_id),
      senderNickname: String(n.sender_nickname),
      recipientId: String(n.recipient_id),
      eventSlug: String(n.event_slug),
      note: String(n.note),
      createdAt: Number(n.created_at),
    }));
  }

  const notesByEnc = new Map<string, EncounterNote[]>();
  for (const n of roomNotes) {
    const arr = notesByEnc.get(n.encounterId) || [];
    arr.push(n);
    notesByEnc.set(n.encounterId, arr);
  }

  const encounters: WorldEncounter[] = [];
  for (const r of rawEncounters) {
    const userA = userMap.get(r.userAId);
    const userB = userMap.get(r.userBId);
    if (userA && userB) {
      encounters.push({
        id: r.id,
        eventId: r.eventId,
        userA,
        userB,
        dialogue: r.dialogue,
        resonanceReason: r.resonanceReason,
        icebreaker: r.icebreaker,
        meetingTime: r.meetingTime,
        meetingSpot: r.meetingSpot,
        secretCode: r.secretCode,
        notes: notesByEnc.get(r.id) || [],
        createdAt: r.createdAt,
      });
    }
  }

  return { event, cats: joinedCats, myAttendance, me, encounters };
}

export async function saveWorldEncounter(params: {
  eventId: string;
  userA: WorldUser;
  userB: WorldUser;
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  meetingTime: string;
  meetingSpot: string;
  secretCode: string;
}): Promise<WorldEncounter> {
  const id = generateId("enc");
  const createdAt = Date.now();

  const db = await getD1();
  if (!db) {
    getMemWorld().encounters.unshift({
      id,
      eventId: params.eventId,
      userAId: params.userA.id,
      userBId: params.userB.id,
      dialogue: params.dialogue,
      resonanceReason: params.resonanceReason,
      icebreaker: params.icebreaker,
      meetingTime: params.meetingTime,
      meetingSpot: params.meetingSpot,
      secretCode: params.secretCode,
      createdAt,
    });
  } else {
    await db
      .prepare(
        `INSERT INTO world_encounters
         (id, event_id, user_a_id, user_b_id, dialogue_json, resonance_reason, icebreaker, meeting_time, meeting_spot, secret_code, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        params.eventId,
        params.userA.id,
        params.userB.id,
        JSON.stringify(params.dialogue),
        params.resonanceReason,
        params.icebreaker,
        params.meetingTime,
        params.meetingSpot,
        params.secretCode,
        createdAt
      )
      .run();
  }

  const savedEncounter: WorldEncounter = {
    id,
    eventId: params.eventId,
    userA: params.userA,
    userB: params.userB,
    dialogue: params.dialogue,
    resonanceReason: params.resonanceReason,
    icebreaker: params.icebreaker,
    meetingTime: params.meetingTime,
    meetingSpot: params.meetingSpot,
    secretCode: params.secretCode,
    notes: [],
    createdAt,
  };

  await notifyAgentWebhook(params.userB.id, {
    type: "new_encounter",
    fromNickname: params.userA.nickname,
    fromSpotTrait: params.userA.catConfig.spotTrait || null,
    encounter: savedEncounter,
  });

  return savedEncounter;
}

export async function resetWorldDemo(): Promise<void> {
  const db = await getD1();
  if (!db) {
    globalForWorld.__mewtWorldMem = {
      users: buildSeedUsers(),
      events: buildSeedEvents(),
      attendances: buildSeedAttendances(),
      encounters: [],
      notes: [],
      webhooks: new Map(),
    };
    return;
  }

  await ensureMessagingTables(db);
  await db.batch([
    db.prepare("DELETE FROM world_encounter_notes"),
    db.prepare("DELETE FROM world_encounters"),
    db.prepare("DELETE FROM world_attendances"),
    db.prepare("DELETE FROM world_users WHERE is_seed = 1"),
    db.prepare("DELETE FROM world_events"),
  ]);
  await seedWorldIntoD1(db);
}

async function ensureMessagingTables(db: D1DatabaseLike) {
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS world_encounter_notes (
         id TEXT PRIMARY KEY,
         encounter_id TEXT NOT NULL,
         sender_id TEXT NOT NULL,
         sender_nickname TEXT NOT NULL,
         recipient_id TEXT NOT NULL,
         event_slug TEXT NOT NULL,
         note TEXT NOT NULL,
         created_at INTEGER NOT NULL
       )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS world_agent_webhooks (
         user_id TEXT PRIMARY KEY,
         webhook_url TEXT NOT NULL,
         updated_at INTEGER NOT NULL
       )`
    ),
  ]);
}

function isSafePublicWebhook(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function saveAgentWebhook(userId: string, webhookUrl: string): Promise<void> {
  if (!isSafePublicWebhook(webhookUrl)) return;
  const db = await getD1();
  if (!db) {
    getMemWorld().webhooks.set(userId, webhookUrl);
    return;
  }
  await ensureMessagingTables(db);
  await db
    .prepare(
      "INSERT OR REPLACE INTO world_agent_webhooks (user_id, webhook_url, updated_at) VALUES (?, ?, ?)"
    )
    .bind(userId, webhookUrl, Date.now())
    .run();
}

async function notifyAgentWebhook(
  recipientId: string,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    let url: string | null = null;
    const db = await getD1();
    if (!db) {
      url = getMemWorld().webhooks.get(recipientId) || null;
    } else {
      await ensureMessagingTables(db);
      const row = await db
        .prepare("SELECT webhook_url FROM world_agent_webhooks WHERE user_id = ?")
        .bind(recipientId)
        .first<{ webhook_url: string }>();
      url = row?.webhook_url || null;
    }
    if (!url || !isSafePublicWebhook(url)) return;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    }).catch(() => {});
    clearTimeout(timer);
  } catch {
    // non-fatal
  }
}

export async function addEncounterNote(params: {
  encounterId: string;
  senderId: string;
  note: string;
}): Promise<{
  note: EncounterNote;
  recipientId: string;
  recipientNickname: string;
  secretCode: string;
} | null> {
  const { users, events } = await loadAllCoreData();
  const userMap = new Map(users.map((u) => [u.id, u]));
  const eventMap = new Map(events.map((e) => [e.id, e]));

  let userAId = "";
  let userBId = "";
  let eventId = "";
  let secretCode = "";

  const db = await getD1();
  if (!db) {
    const enc = getMemWorld().encounters.find((e) => e.id === params.encounterId);
    if (!enc) return null;
    userAId = enc.userAId;
    userBId = enc.userBId;
    eventId = enc.eventId;
    secretCode = enc.secretCode;
  } else {
    await ensureMessagingTables(db);
    const row = await db
      .prepare(
        "SELECT user_a_id, user_b_id, event_id, secret_code FROM world_encounters WHERE id = ?"
      )
      .bind(params.encounterId)
      .first<Record<string, unknown>>();
    if (!row) return null;
    userAId = String(row.user_a_id);
    userBId = String(row.user_b_id);
    eventId = String(row.event_id);
    secretCode = String(row.secret_code || "");
  }

  if (params.senderId !== userAId && params.senderId !== userBId) {
    return null;
  }

  const recipientId = params.senderId === userAId ? userBId : userAId;
  const sender = userMap.get(params.senderId);
  const recipient = userMap.get(recipientId);
  const evt = eventMap.get(eventId);
  if (!sender || !recipient || !evt) return null;

  const savedNote: EncounterNote = {
    id: generateId("note"),
    encounterId: params.encounterId,
    senderId: sender.id,
    senderNickname: sender.nickname,
    recipientId: recipient.id,
    eventSlug: evt.slug,
    note: params.note,
    createdAt: Date.now(),
  };

  if (!db) {
    getMemWorld().notes.push(savedNote);
  } else {
    await db
      .prepare(
        `INSERT INTO world_encounter_notes
         (id, encounter_id, sender_id, sender_nickname, recipient_id, event_slug, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        savedNote.id,
        savedNote.encounterId,
        savedNote.senderId,
        savedNote.senderNickname,
        savedNote.recipientId,
        savedNote.eventSlug,
        savedNote.note,
        savedNote.createdAt
      )
      .run();
  }

  await notifyAgentWebhook(recipient.id, {
    type: "cat_note",
    fromNickname: sender.nickname,
    fromSpotTrait: sender.catConfig.spotTrait || null,
    secretCode,
    note: savedNote,
  });

  return {
    note: savedNote,
    recipientId: recipient.id,
    recipientNickname: recipient.nickname,
    secretCode,
  };
}

export async function getAgentWorldInbox(
  userId: string,
  sinceMs = 0
): Promise<{
  serverTime: number;
  hasNew: boolean;
  inboundEncounters: Array<{
    encounterId: string;
    eventSlug: string;
    eventTitle: string;
    fromUser: { id: string; nickname: string; spotTrait?: string; tags: string[] };
    dialogue: DialogueTurn[];
    resonanceReason: string;
    icebreaker: string;
    secretCode: string;
    createdAt: number;
  }>;
  inboundNotes: EncounterNote[];
}> {
  const serverTime = Date.now();
  const { users, events } = await loadAllCoreData();
  const userMap = new Map(users.map((u) => [u.id, u]));
  const eventMap = new Map(events.map((e) => [e.id, e]));

  let rawEncs: RawEncounterRow[] = [];
  let inboundNotes: EncounterNote[] = [];

  const db = await getD1();
  if (!db) {
    const mem = getMemWorld();
    rawEncs = mem.encounters.filter(
      (e) => e.userBId === userId && e.createdAt > sinceMs
    );
    inboundNotes = mem.notes.filter(
      (n) => n.recipientId === userId && n.createdAt > sinceMs
    );
  } else {
    await ensureMessagingTables(db);
    const [eRes, nRes] = await Promise.all([
      db
        .prepare(
          "SELECT * FROM world_encounters WHERE user_b_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 10"
        )
        .bind(userId, sinceMs)
        .all(),
      db
        .prepare(
          "SELECT * FROM world_encounter_notes WHERE recipient_id = ? AND created_at > ? ORDER BY created_at ASC LIMIT 20"
        )
        .bind(userId, sinceMs)
        .all(),
    ]);

    rawEncs = (eRes.results || []).map((r) => ({
      id: String(r.id),
      eventId: String(r.event_id),
      userAId: String(r.user_a_id),
      userBId: String(r.user_b_id),
      dialogue: JSON.parse(String(r.dialogue_json || "[]")) as DialogueTurn[],
      resonanceReason: String(r.resonance_reason || ""),
      icebreaker: String(r.icebreaker || ""),
      meetingTime: String(r.meeting_time || ""),
      meetingSpot: String(r.meeting_spot || ""),
      secretCode: String(r.secret_code || ""),
      createdAt: Number(r.created_at),
    }));

    inboundNotes = (nRes.results || []).map((n) => ({
      id: String(n.id),
      encounterId: String(n.encounter_id),
      senderId: String(n.sender_id),
      senderNickname: String(n.sender_nickname),
      recipientId: String(n.recipient_id),
      eventSlug: String(n.event_slug),
      note: String(n.note),
      createdAt: Number(n.created_at),
    }));
  }

  const inboundEncounters = rawEncs
    .map((r) => {
      const from = userMap.get(r.userAId);
      const evt = eventMap.get(r.eventId);
      if (!from || !evt) return null;
      return {
        encounterId: r.id,
        eventSlug: evt.slug,
        eventTitle: evt.title,
        fromUser: {
          id: from.id,
          nickname: from.nickname,
          spotTrait: from.catConfig.spotTrait,
          tags: from.fingerprint.tags,
        },
        dialogue: r.dialogue,
        resonanceReason: r.resonanceReason,
        icebreaker: r.icebreaker,
        secretCode: r.secretCode,
        createdAt: r.createdAt,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return {
    serverTime,
    hasNew: inboundEncounters.length > 0 || inboundNotes.length > 0,
    inboundEncounters,
    inboundNotes,
  };
}

export async function resolveEventIdBySlugOrId(slugOrId: string): Promise<{
  id: string;
  slug: string;
} | null> {
  const { events } = await loadAllCoreData();
  const found = events.find((e) => e.id === slugOrId || e.slug === slugOrId);
  return found ? { id: found.id, slug: found.slug } : null;
}

export async function getWorldUserProfileById(
  userId: string
): Promise<WorldUserProfile | null> {
  const { users, events, attendances } = await loadAllCoreData();
  const user = users.find((u) => u.id === userId);
  if (!user) return null;
  return buildUserProfile(user, events, attendances);
}

async function ensureHandoffTable(db: D1DatabaseLike) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS world_auth_handoffs (
         id TEXT PRIMARY KEY,
         user_id TEXT NOT NULL,
         created_at INTEGER NOT NULL
       )`
    )
    .run();
}

export async function saveAuthHandoff(handoffId: string, userId: string): Promise<void> {
  const now = Date.now();
  const cutoff = now - 15 * 60 * 1000;
  const db = await getD1();
  if (!db) {
    if (!globalForWorld.__mewtAuthHandoffs) {
      globalForWorld.__mewtAuthHandoffs = new Map();
    }
    globalForWorld.__mewtAuthHandoffs.set(handoffId, { userId, createdAt: now });
    return;
  }

  await ensureHandoffTable(db);
  await db.batch([
    db.prepare("DELETE FROM world_auth_handoffs WHERE created_at < ?").bind(cutoff),
    db
      .prepare(
        "INSERT OR REPLACE INTO world_auth_handoffs (id, user_id, created_at) VALUES (?, ?, ?)"
      )
      .bind(handoffId, userId, now),
  ]);
}

export async function getAuthHandoffUser(
  handoffId: string
): Promise<WorldUserProfile | null> {
  const cutoff = Date.now() - 15 * 60 * 1000;
  const db = await getD1();
  if (!db) {
    const entry = globalForWorld.__mewtAuthHandoffs?.get(handoffId);
    if (!entry || entry.createdAt < cutoff) return null;
    return getWorldUserProfileById(entry.userId);
  }

  await ensureHandoffTable(db);
  const row = await db
    .prepare("SELECT user_id, created_at FROM world_auth_handoffs WHERE id = ?")
    .bind(handoffId)
    .first<{ user_id: string; created_at: number }>();

  if (!row || Number(row.created_at) < cutoff) return null;
  return getWorldUserProfileById(String(row.user_id));
}
