import { getCloudflareContext } from "@opennextjs/cloudflare";
import type {
  Appointment,
  DecisionStatus,
  DialogueTurn,
  Fingerprint,
  Participant,
  ParticipantStatus,
  StoreData,
} from "./types";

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

function createSeedParticipants(): Participant[] {
  const now = Date.now();
  return [
    {
      id: "seed-lin",
      nickname: "林屿",
      appearance: "深灰冲锋衣 + 挂着复古胶片相机的帆布包",
      rawBio:
        "刚裸辞写一个本地优先的个人记忆 CLI，极度讨厌需要注册登录的臃肿 Web 应用，最近在循环听落日飞车和后摇。",
      sourceUrl: "https://github.com/example-linyu",
      fingerprint: {
        tags: ["反臃肿UI洁癖", "Local-First信徒", "深夜听后摇"],
        vibe: "追求极简秩序的冷静实用主义者",
        hiddenHook: "对一切强制注册和多余弹窗有生理性厌恶，偏爱命令行里的确定性。",
      },
      status: "waiting",
      isSeed: true,
      createdAt: now - 50000,
    },
    {
      id: "seed-momo",
      nickname: "Momo",
      appearance: "米白针织衫 + 银框眼镜 + 电脑背面贴着黑猫贴纸",
      rawBio:
        "交互设计师转独立开发，觉得现在的 AI 聊天框是最懒惰的产品形态，想做那种‘零对话框、只给结果’的安静工具。",
      sourceUrl: "",
      fingerprint: {
        tags: ["反对话框设计", "安静工具主义", "设计转全栈"],
        vibe: "审美挑剔但极其克制的体验派",
        hiddenHook: "坚信最好的 AI 产品应该像空气一样隐身，而不是天天弹气泡跟你寒暄。",
      },
      status: "waiting",
      isSeed: true,
      createdAt: now - 40000,
    },
    {
      id: "seed-kai",
      nickname: "阿凯 Kai",
      appearance: "黑色连帽卫衣 + 戴着 AirPods Max 挂在脖子上",
      rawBio:
        "写了五年 Go 后端，最近用自己的 Personal Agent 帮自己自动筛选周末活动和抢羽毛球场，结果发现 Agent 比我更爱出门。",
      sourceUrl: "",
      fingerprint: {
        tags: ["Go并发控", "外包生活给Agent", "被动社交实验"],
        vibe: "爱折腾自动化脚本的冷幽默工程师",
        hiddenHook: "自己懒得做决定，但只要脚本帮他定好时间地点，反而会乖乖赴约。",
      },
      status: "waiting",
      isSeed: true,
      createdAt: now - 30000,
    },
    {
      id: "seed-sylvia",
      nickname: "Sylvia",
      appearance: "卡其色风衣 + 手里拿着一本贴满荧光便签的实体笔记本",
      rawBio:
        "在研究怎么让大厂出来的产品经理重新找回‘手搓原型’的快乐，业余在漕河泾周边评测独立咖啡馆的浓缩萃取。",
      sourceUrl: "",
      fingerprint: {
        tags: ["手搓原型复兴", "浓缩咖啡评委", "反PPT叙事"],
        vibe: "敏锐、接地气且讨厌空谈方法论的行动派",
        hiddenHook: "听不下去超过三页的宏大愿景，但愿意为了一个惊艳的小交互聊一整晚。",
      },
      status: "waiting",
      isSeed: true,
      createdAt: now - 20000,
    },
    {
      id: "seed-zero",
      nickname: "Zero",
      appearance: "藏青色格子衬衫 + 机械键盘随身党",
      rawBio:
        "在搞多 Agent 辩论系统，想验证两个不同立场的 Agent 吵完架后能不能帮人类省掉 80% 的无效寒暄。",
      sourceUrl: "",
      fingerprint: {
        tags: ["多Agent博弈", "反无效寒暄", "机械键盘随身"],
        vibe: "热衷社会学实验的技术极客",
        hiddenHook: "社恐到害怕自我介绍，但极度享受观察两个 AI 替自己破冰的荒诞感。",
      },
      status: "waiting",
      isSeed: true,
      createdAt: now - 10000,
    },
  ];
}

// Fallback in-memory store for plain `next dev` without Cloudflare bindings
const globalForStore = globalThis as unknown as {
  __ping2045MemStore?: StoreData;
  __ping2045D1Initialized?: boolean;
};

function getMemStore(): StoreData {
  if (!globalForStore.__ping2045MemStore) {
    globalForStore.__ping2045MemStore = {
      participants: createSeedParticipants(),
      appointments: [],
    };
  }
  return globalForStore.__ping2045MemStore;
}

async function getD1(): Promise<D1DatabaseLike | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    const db = env?.DB as D1DatabaseLike | undefined;
    if (!db) return null;

    if (!globalForStore.__ping2045D1Initialized) {
      // Ensure seeds exist when D1 is brand new
      const row = await db.prepare("SELECT COUNT(*) as cnt FROM participants").first<{ cnt: number }>();
      if (!row || Number(row.cnt) === 0) {
        await insertSeedsIntoD1(db);
      }
      globalForStore.__ping2045D1Initialized = true;
    }
    return db;
  } catch {
    return null;
  }
}

async function insertSeedsIntoD1(db: D1DatabaseLike) {
  const seeds = createSeedParticipants();
  const stmts = seeds.map((p) =>
    db
      .prepare(
        `INSERT OR IGNORE INTO participants
         (id, nickname, appearance, raw_bio, source_url, source_excerpt, fingerprint_json, status, is_seed, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        p.id,
        p.nickname,
        p.appearance,
        p.rawBio,
        p.sourceUrl || null,
        p.sourceExcerpt || null,
        JSON.stringify(p.fingerprint),
        p.status,
        p.isSeed ? 1 : 0,
        p.createdAt
      )
  );
  await db.batch(stmts);
}

function rowToParticipant(r: Record<string, unknown>): Participant {
  return {
    id: String(r.id),
    nickname: String(r.nickname),
    appearance: String(r.appearance),
    rawBio: String(r.raw_bio || ""),
    sourceUrl: r.source_url ? String(r.source_url) : undefined,
    sourceExcerpt: r.source_excerpt ? String(r.source_excerpt) : undefined,
    fingerprint: JSON.parse(String(r.fingerprint_json)) as Fingerprint,
    status: String(r.status) as ParticipantStatus,
    isSeed: Number(r.is_seed) === 1,
    createdAt: Number(r.created_at),
  };
}

function rowToAppointment(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    userAId: String(r.user_a_id),
    userBId: String(r.user_b_id),
    userANickname: String(r.user_a_nickname),
    userBNickname: String(r.user_b_nickname),
    userAAppearance: String(r.user_a_appearance),
    userBAppearance: String(r.user_b_appearance),
    userATags: JSON.parse(String(r.user_a_tags_json)) as string[],
    userBTags: JSON.parse(String(r.user_b_tags_json)) as string[],
    dialogue: JSON.parse(String(r.dialogue_json)) as DialogueTurn[],
    resonanceReason: String(r.resonance_reason),
    icebreaker: String(r.icebreaker),
    meetingTime: String(r.meeting_time),
    meetingSpot: String(r.meeting_spot),
    secretCode: String(r.secret_code),
    statusA: String(r.status_a) as DecisionStatus,
    statusB: String(r.status_b) as DecisionStatus,
    createdAt: Number(r.created_at),
  };
}

export function generateId(prefix: string): string {
  const hex =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 8)
      : Math.random().toString(16).slice(2, 10);
  return `${prefix}_${hex}`;
}

export async function getStore(): Promise<StoreData> {
  const db = await getD1();
  if (!db) return getMemStore();

  const [pRes, aRes] = await Promise.all([
    db.prepare("SELECT * FROM participants ORDER BY is_seed ASC, created_at DESC").all(),
    db.prepare("SELECT * FROM appointments ORDER BY created_at DESC").all(),
  ]);

  return {
    participants: (pRes.results || []).map(rowToParticipant),
    appointments: (aRes.results || []).map(rowToAppointment),
  };
}

export async function addParticipant(p: Participant): Promise<Participant> {
  const db = await getD1();
  if (!db) {
    const store = getMemStore();
    store.participants.unshift(p);
    return p;
  }

  await db
    .prepare(
      `INSERT INTO participants
       (id, nickname, appearance, raw_bio, source_url, source_excerpt, fingerprint_json, status, is_seed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      p.id,
      p.nickname,
      p.appearance,
      p.rawBio,
      p.sourceUrl || null,
      p.sourceExcerpt || null,
      JSON.stringify(p.fingerprint),
      p.status,
      p.isSeed ? 1 : 0,
      p.createdAt
    )
    .run();

  return p;
}

export async function getParticipant(id: string): Promise<Participant | undefined> {
  const db = await getD1();
  if (!db) {
    return getMemStore().participants.find((p) => p.id === id);
  }

  const row = await db.prepare("SELECT * FROM participants WHERE id = ?").bind(id).first();
  return row ? rowToParticipant(row) : undefined;
}

export async function getWaitingCount(): Promise<number> {
  const db = await getD1();
  if (!db) {
    return getMemStore().participants.filter((p) => p.status === "waiting").length;
  }

  const row = await db
    .prepare("SELECT COUNT(*) as cnt FROM participants WHERE status = 'waiting'")
    .first<{ cnt: number }>();
  return Number(row?.cnt || 0);
}

export async function getActiveAppointmentForUser(userId: string): Promise<Appointment | undefined> {
  const db = await getD1();
  if (!db) {
    return getMemStore().appointments.find(
      (a) =>
        (a.userAId === userId || a.userBId === userId) &&
        a.statusA !== "declined" &&
        a.statusB !== "declined"
    );
  }

  const row = await db
    .prepare(
      `SELECT * FROM appointments
       WHERE (user_a_id = ? OR user_b_id = ?)
         AND status_a != 'declined'
         AND status_b != 'declined'
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .bind(userId, userId)
    .first();

  return row ? rowToAppointment(row) : undefined;
}

/**
 * Atomically claim the next waiting pair.
 * If preferredUserId is provided (first-person user action: "let MY cat make a friend"),
 * always anchor the pair on that user's cat and match them with an available peer.
 */
export async function claimNextWaitingPair(
  preferredUserId?: string
): Promise<[Participant, Participant] | null> {
  const db = await getD1();
  if (!db) {
    const store = getMemStore();
    if (preferredUserId) {
      const me = store.participants.find((p) => p.id === preferredUserId);
      const peer = store.participants.find(
        (p) => p.id !== preferredUserId && p.status === "waiting"
      );
      if (me && peer) {
        me.status = "matched";
        peer.status = "matched";
        return [me, peer];
      }
    }
    const waiting = store.participants.filter((p) => p.status === "waiting");
    if (waiting.length < 2) return null;
    const humans = waiting.filter((p) => !p.isSeed);
    const seeds = waiting.filter((p) => p.isSeed);
    const pair: [Participant, Participant] =
      humans.length >= 2
        ? [humans[0], humans[1]]
        : humans.length === 1 && seeds.length >= 1
        ? [humans[0], seeds[0]]
        : [seeds[0], seeds[1]];
    pair[0].status = "matched";
    pair[1].status = "matched";
    return pair;
  }

  if (preferredUserId) {
    const meRow = await db
      .prepare("SELECT * FROM participants WHERE id = ?")
      .bind(preferredUserId)
      .first();
    const peerRow = await db
      .prepare(
        `SELECT * FROM participants
         WHERE id != ? AND status = 'waiting'
         ORDER BY is_seed ASC, created_at DESC
         LIMIT 1`
      )
      .bind(preferredUserId)
      .first();

    if (meRow && peerRow) {
      const me = rowToParticipant(meRow);
      const peer = rowToParticipant(peerRow);
      const claimPeer = await db
        .prepare("UPDATE participants SET status = 'matched' WHERE id = ? AND status = 'waiting'")
        .bind(peer.id)
        .run();
      if ((claimPeer.meta?.changes ?? 0) > 0) {
        await db
          .prepare("UPDATE participants SET status = 'matched' WHERE id = ?")
          .bind(me.id)
          .run();
        me.status = "matched";
        peer.status = "matched";
        return [me, peer];
      }
    }
  }

  const res = await db
    .prepare(
      `SELECT * FROM participants
       WHERE status = 'waiting'
       ORDER BY is_seed ASC, created_at DESC
       LIMIT 2`
    )
    .all();

  const rows = res.results || [];
  if (rows.length < 2) return null;

  const a = rowToParticipant(rows[0]);
  const b = rowToParticipant(rows[1]);

  // Optimistic atomic claim in D1
  const claimA = await db
    .prepare("UPDATE participants SET status = 'matched' WHERE id = ? AND status = 'waiting'")
    .bind(a.id)
    .run();
  if ((claimA.meta?.changes ?? 0) === 0) return null;

  const claimB = await db
    .prepare("UPDATE participants SET status = 'matched' WHERE id = ? AND status = 'waiting'")
    .bind(b.id)
    .run();
  if ((claimB.meta?.changes ?? 0) === 0) {
    // Roll back A
    await db.prepare("UPDATE participants SET status = 'waiting' WHERE id = ?").bind(a.id).run();
    return null;
  }

  a.status = "matched";
  b.status = "matched";
  return [a, b];
}

export async function releasePairToWaiting(userAId: string, userBId: string): Promise<void> {
  const db = await getD1();
  if (!db) {
    const store = getMemStore();
    for (const p of store.participants) {
      if (p.id === userAId || p.id === userBId) p.status = "waiting";
    }
    return;
  }

  await db.batch([
    db.prepare("UPDATE participants SET status = 'waiting' WHERE id = ?").bind(userAId),
    db.prepare("UPDATE participants SET status = 'waiting' WHERE id = ?").bind(userBId),
  ]);
}

export async function commitAppointment(
  appointment: Appointment,
  isUserASeed: boolean,
  isUserBSeed: boolean
): Promise<Appointment> {
  // Auto-accept on behalf of seed personas so single-user demos can unlock mutual confirmation
  if (isUserASeed) appointment.statusA = "accepted";
  if (isUserBSeed) appointment.statusB = "accepted";

  const db = await getD1();
  if (!db) {
    const store = getMemStore();
    store.appointments.unshift(appointment);
    return appointment;
  }

  await db
    .prepare(
      `INSERT INTO appointments (
        id, user_a_id, user_b_id, user_a_nickname, user_b_nickname,
        user_a_appearance, user_b_appearance, user_a_tags_json, user_b_tags_json,
        dialogue_json, resonance_reason, icebreaker, meeting_time, meeting_spot,
        secret_code, status_a, status_b, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      appointment.id,
      appointment.userAId,
      appointment.userBId,
      appointment.userANickname,
      appointment.userBNickname,
      appointment.userAAppearance,
      appointment.userBAppearance,
      JSON.stringify(appointment.userATags),
      JSON.stringify(appointment.userBTags),
      JSON.stringify(appointment.dialogue),
      appointment.resonanceReason,
      appointment.icebreaker,
      appointment.meetingTime,
      appointment.meetingSpot,
      appointment.secretCode,
      appointment.statusA,
      appointment.statusB,
      appointment.createdAt
    )
    .run();

  return appointment;
}

export async function respondToAppointment(
  appointmentId: string,
  userId: string,
  decision: "accepted" | "declined"
): Promise<Appointment | null> {
  const db = await getD1();
  if (!db) {
    const store = getMemStore();
    const appt = store.appointments.find((a) => a.id === appointmentId);
    if (!appt) return null;
    if (appt.userAId === userId) appt.statusA = decision;
    else if (appt.userBId === userId) appt.statusB = decision;
    else return null;

    const userA = store.participants.find((p) => p.id === appt.userAId);
    const userB = store.participants.find((p) => p.id === appt.userBId);
    if (decision === "declined") {
      if (userA) userA.status = "waiting";
      if (userB) userB.status = "waiting";
    } else if (appt.statusA === "accepted" && appt.statusB === "accepted") {
      if (userA) userA.status = "confirmed";
      if (userB) userB.status = "confirmed";
    }
    return appt;
  }

  const row = await db
    .prepare("SELECT * FROM appointments WHERE id = ?")
    .bind(appointmentId)
    .first();
  if (!row) return null;

  const appt = rowToAppointment(row);
  if (appt.userAId === userId) appt.statusA = decision;
  else if (appt.userBId === userId) appt.statusB = decision;
  else return null;

  const stmts: D1PreparedStatementLike[] = [
    db
      .prepare("UPDATE appointments SET status_a = ?, status_b = ? WHERE id = ?")
      .bind(appt.statusA, appt.statusB, appt.id),
  ];

  if (decision === "declined") {
    stmts.push(
      db.prepare("UPDATE participants SET status = 'waiting' WHERE id = ?").bind(appt.userAId),
      db.prepare("UPDATE participants SET status = 'waiting' WHERE id = ?").bind(appt.userBId)
    );
  } else if (appt.statusA === "accepted" && appt.statusB === "accepted") {
    stmts.push(
      db.prepare("UPDATE participants SET status = 'confirmed' WHERE id = ?").bind(appt.userAId),
      db.prepare("UPDATE participants SET status = 'confirmed' WHERE id = ?").bind(appt.userBId)
    );
  }

  await db.batch(stmts);
  return appt;
}

export async function resetDemoStore(keepHumans = false): Promise<StoreData> {
  const db = await getD1();
  if (!db) {
    const current = getMemStore();
    const humans = keepHumans
      ? current.participants
          .filter((p) => !p.isSeed)
          .map((p) => ({ ...p, status: "waiting" as const }))
      : [];
    globalForStore.__ping2045MemStore = {
      participants: [...humans, ...createSeedParticipants()],
      appointments: [],
    };
    return globalForStore.__ping2045MemStore;
  }

  if (keepHumans) {
    await db.batch([
      db.prepare("DELETE FROM appointments"),
      db.prepare("DELETE FROM participants WHERE is_seed = 1"),
      db.prepare("UPDATE participants SET status = 'waiting' WHERE is_seed = 0"),
    ]);
  } else {
    await db.batch([
      db.prepare("DELETE FROM appointments"),
      db.prepare("DELETE FROM participants"),
    ]);
  }

  await insertSeedsIntoD1(db);
  return getStore();
}
