import { getCloudflareContext } from "@opennextjs/cloudflare";
import { generateId } from "./store";
import type {
  AgentProposal,
  EnrichedProposal,
  EventSource,
  HubEvent,
  HumanDecision,
  ProposalStatus,
  RegisteredAgent,
} from "./hub-types";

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

function createSeedEvents(): HubEvent[] {
  const now = Date.now();
  return [
    {
      id: "evt_ship_it_sunday",
      slug: "ship-it-sunday",
      source: "luma",
      title: "Ship it Sunday 2026 · 漕河泾压轴场",
      lens: "hackathon",
      timeLabel: "今天 12:00 - 19:00 · 散场偶遇 20:45",
      startIso: "20261206T204500",
      location: "漕河泾 AI Hacker House",
      district: "漕河泾",
      costCny: 0,
      tags: ["Agent社交", "手搓原型", "独立开发", "漕河泾"],
      summary: "年度压轴场，探索 AI 如何把人从线上带到线下建立真实连接；内含 2D Agent 碰瓷游乐场。",
      spotsLeft: 6,
      hasPlayground: true,
      createdAt: now - 40000,
    },
    {
      id: "evt_badminton_chj",
      slug: "caohejing-badminton",
      source: "quyundong",
      title: "漕河泾羽毛球中级双打局（缺 1 人）",
      lens: "sports",
      timeLabel: "周四 20:00 - 22:00",
      startIso: "20261210T200000",
      location: "漕河泾开发区体育中心 4 号场",
      district: "漕河泾",
      costCny: 45,
      tags: ["羽毛球", "夜场流汗", "漕河泾", "中级双打"],
      summary: "3 位周边程序员/设计师已锁场，临时缺 1 位搭子，AA 场费含球 ¥45。",
      spotsLeft: 1,
      hasPlayground: false,
      createdAt: now - 30000,
    },
    {
      id: "evt_coffee_salon",
      slug: "xuhui-coffee-salon",
      source: "host_direct",
      title: "独立咖啡馆 · 非虚构共读与手冲夜",
      lens: "salon",
      timeLabel: "周五 19:30 - 21:30",
      startIso: "20261211T193000",
      location: "徐汇襄阳南路 · 默白咖啡",
      district: "徐汇",
      costCny: 0,
      tags: ["非虚构阅读", "手冲咖啡", "反尬聊", "慢社交"],
      summary: "主理人直连接入：不自我介绍，每人只带一段最近划线的话来交换一杯手冲。",
      spotsLeft: 3,
      hasPlayground: false,
      createdAt: now - 20000,
    },
    {
      id: "evt_film_walk",
      slug: "anfu-film-walk",
      source: "community_crawl",
      title: "周六安福路 → 漕河泾 胶片扫街小队",
      lens: "photo",
      timeLabel: "周六 14:00 - 17:00",
      startIso: "20261212T140000",
      location: "安福路话剧中心门口集合",
      district: "静安/徐汇",
      costCny: 0,
      tags: ["胶片摄影", "Citywalk", "周末放风"],
      summary: "社区帖自动聚合：带一台胶片机或手机漫步 5 公里，拍完找家小店看片。",
      spotsLeft: 4,
      hasPlayground: false,
      createdAt: now - 10000,
    },
  ];
}

function createSeedAgents(): RegisteredAgent[] {
  const now = Date.now();
  return [
    {
      id: "agt_lewis_demo",
      ownerName: "Lewis",
      agentName: "Lewis 的 Personal Agent (GPT Bot)",
      homeDistrict: "漕河泾",
      interests: ["Agent社交", "手搓原型", "羽毛球", "手冲咖啡", "漕河泾"],
      autoBookMaxCny: 0,
      lastSeenAt: now,
      createdAt: now - 60000,
    },
  ];
}

interface HubMemData {
  events: HubEvent[];
  agents: RegisteredAgent[];
  proposals: AgentProposal[];
}

const globalForHub = globalThis as unknown as {
  __pingHubMem?: HubMemData;
  __pingHubD1Seeded?: boolean;
};

function getMemHub(): HubMemData {
  if (!globalForHub.__pingHubMem) {
    globalForHub.__pingHubMem = {
      events: createSeedEvents(),
      agents: createSeedAgents(),
      proposals: [],
    };
  }
  return globalForHub.__pingHubMem;
}

async function getD1(): Promise<D1DatabaseLike | null> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as Record<string, unknown> | undefined;
    const db = env?.DB as D1DatabaseLike | undefined;
    if (!db) return null;

    if (!globalForHub.__pingHubD1Seeded) {
      const evtCount = await db
        .prepare("SELECT COUNT(*) as cnt FROM hub_events")
        .first<{ cnt: number }>();
      if (!evtCount || Number(evtCount.cnt) === 0) {
        await seedEventsD1(db);
      }
      const agtCount = await db
        .prepare("SELECT COUNT(*) as cnt FROM registered_agents")
        .first<{ cnt: number }>();
      if (!agtCount || Number(agtCount.cnt) === 0) {
        await seedAgentsD1(db);
      }
      globalForHub.__pingHubD1Seeded = true;
    }
    return db;
  } catch {
    return null;
  }
}

async function seedEventsD1(db: D1DatabaseLike) {
  const events = createSeedEvents();
  await db.batch(
    events.map((e) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO hub_events
           (id, slug, source, title, lens, time_label, start_iso, location, district, cost_cny, tags_json, summary, spots_left, has_playground, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          e.id,
          e.slug,
          e.source,
          e.title,
          e.lens,
          e.timeLabel,
          e.startIso,
          e.location,
          e.district,
          e.costCny,
          JSON.stringify(e.tags),
          e.summary,
          e.spotsLeft,
          e.hasPlayground ? 1 : 0,
          e.createdAt
        )
    )
  );
}

async function seedAgentsD1(db: D1DatabaseLike) {
  const agents = createSeedAgents();
  await db.batch(
    agents.map((a) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO registered_agents
           (id, owner_name, agent_name, home_district, interests_json, auto_book_max_cny, webhook_url, last_seen_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          a.id,
          a.ownerName,
          a.agentName,
          a.homeDistrict,
          JSON.stringify(a.interests),
          a.autoBookMaxCny,
          a.webhookUrl || null,
          a.lastSeenAt,
          a.createdAt
        )
    )
  );
}

function rowToEvent(r: Record<string, unknown>): HubEvent {
  return {
    id: String(r.id),
    slug: String(r.slug),
    source: String(r.source) as EventSource,
    title: String(r.title),
    lens: String(r.lens),
    timeLabel: String(r.time_label),
    startIso: String(r.start_iso),
    location: String(r.location),
    district: String(r.district),
    costCny: Number(r.cost_cny || 0),
    tags: JSON.parse(String(r.tags_json || "[]")) as string[],
    summary: String(r.summary || ""),
    spotsLeft: Number(r.spots_left || 1),
    hasPlayground: Number(r.has_playground) === 1,
    createdAt: Number(r.created_at),
  };
}

function rowToAgent(r: Record<string, unknown>): RegisteredAgent {
  return {
    id: String(r.id),
    ownerName: String(r.owner_name),
    agentName: String(r.agent_name),
    homeDistrict: String(r.home_district),
    interests: JSON.parse(String(r.interests_json || "[]")) as string[],
    autoBookMaxCny: Number(r.auto_book_max_cny || 0),
    webhookUrl: r.webhook_url ? String(r.webhook_url) : undefined,
    lastSeenAt: Number(r.last_seen_at),
    createdAt: Number(r.created_at),
  };
}

function rowToProposal(r: Record<string, unknown>): AgentProposal {
  return {
    id: String(r.id),
    agentId: String(r.agent_id),
    eventId: String(r.event_id),
    matchScore: Number(r.match_score || 80),
    whyMatch: String(r.why_match || ""),
    status: String(r.status) as ProposalStatus,
    autonomyLevel: r.autonomy_level ? (String(r.autonomy_level) as "L1" | "L2" | "L3") : undefined,
    agentNote: r.agent_note ? String(r.agent_note) : undefined,
    humanDecision: String(r.human_decision || "pending") as HumanDecision,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

export async function getHubState(): Promise<{
  events: HubEvent[];
  agents: RegisteredAgent[];
  proposals: EnrichedProposal[];
}> {
  const db = await getD1();
  let events: HubEvent[];
  let agents: RegisteredAgent[];
  let proposals: AgentProposal[];

  if (!db) {
    const mem = getMemHub();
    events = mem.events;
    agents = mem.agents;
    proposals = mem.proposals;
  } else {
    const [eRes, aRes, pRes] = await Promise.all([
      db.prepare("SELECT * FROM hub_events ORDER BY created_at DESC").all(),
      db.prepare("SELECT * FROM registered_agents ORDER BY last_seen_at DESC").all(),
      db.prepare("SELECT * FROM agent_proposals ORDER BY updated_at DESC").all(),
    ]);
    events = (eRes.results || []).map(rowToEvent);
    agents = (aRes.results || []).map(rowToAgent);
    proposals = (pRes.results || []).map(rowToProposal);
  }

  const eventMap = new Map(events.map((e) => [e.id, e]));
  const agentMap = new Map(agents.map((a) => [a.id, a]));

  const enriched: EnrichedProposal[] = [];
  for (const p of proposals) {
    const event = eventMap.get(p.eventId);
    const agent = agentMap.get(p.agentId);
    if (event && agent) {
      enriched.push({ ...p, event, agent });
    }
  }

  return { events, agents, proposals: enriched };
}

export async function registerAgent(input: {
  id?: string;
  ownerName: string;
  agentName: string;
  homeDistrict: string;
  interests: string[];
  autoBookMaxCny: number;
  webhookUrl?: string;
}): Promise<RegisteredAgent> {
  const now = Date.now();
  const agent: RegisteredAgent = {
    id: input.id?.trim() || generateId("agt"),
    ownerName: input.ownerName,
    agentName: input.agentName,
    homeDistrict: input.homeDistrict,
    interests: input.interests,
    autoBookMaxCny: input.autoBookMaxCny,
    webhookUrl: input.webhookUrl || undefined,
    lastSeenAt: now,
    createdAt: now,
  };

  const db = await getD1();
  if (!db) {
    const mem = getMemHub();
    const idx = mem.agents.findIndex((a) => a.id === agent.id);
    if (idx >= 0) mem.agents[idx] = agent;
    else mem.agents.unshift(agent);
    return agent;
  }

  await db
    .prepare(
      `INSERT INTO registered_agents
       (id, owner_name, agent_name, home_district, interests_json, auto_book_max_cny, webhook_url, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         owner_name = excluded.owner_name,
         agent_name = excluded.agent_name,
         home_district = excluded.home_district,
         interests_json = excluded.interests_json,
         auto_book_max_cny = excluded.auto_book_max_cny,
         webhook_url = excluded.webhook_url,
         last_seen_at = excluded.last_seen_at`
    )
    .bind(
      agent.id,
      agent.ownerName,
      agent.agentName,
      agent.homeDistrict,
      JSON.stringify(agent.interests),
      agent.autoBookMaxCny,
      agent.webhookUrl || null,
      agent.lastSeenAt,
      agent.createdAt
    )
    .run();

  return agent;
}

export async function touchAgentHeartbeat(agentId: string): Promise<void> {
  const now = Date.now();
  const db = await getD1();
  if (!db) {
    const a = getMemHub().agents.find((x) => x.id === agentId);
    if (a) a.lastSeenAt = now;
    return;
  }
  await db
    .prepare("UPDATE registered_agents SET last_seen_at = ? WHERE id = ?")
    .bind(now, agentId)
    .run();
}

export async function createHubEvent(input: Omit<HubEvent, "id" | "createdAt">): Promise<HubEvent> {
  const event: HubEvent = {
    ...input,
    id: generateId("evt"),
    createdAt: Date.now(),
  };

  const db = await getD1();
  if (!db) {
    getMemHub().events.unshift(event);
    return event;
  }

  await db
    .prepare(
      `INSERT INTO hub_events
       (id, slug, source, title, lens, time_label, start_iso, location, district, cost_cny, tags_json, summary, spots_left, has_playground, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      event.id,
      event.slug,
      event.source,
      event.title,
      event.lens,
      event.timeLabel,
      event.startIso,
      event.location,
      event.district,
      event.costCny,
      JSON.stringify(event.tags),
      event.summary,
      event.spotsLeft,
      event.hasPlayground ? 1 : 0,
      event.createdAt
    )
    .run();

  return event;
}

function scoreEventForAgent(event: HubEvent, agent: RegisteredAgent): { score: number; why: string } {
  let score = 62;
  const reasons: string[] = [];

  if (event.district.includes(agent.homeDistrict) || agent.homeDistrict.includes(event.district)) {
    score += 18;
    reasons.push(`就在你的常驻区「${agent.homeDistrict}」`);
  }

  const matchedTags = event.tags.filter((t) =>
    agent.interests.some((i) => t.toLowerCase().includes(i.toLowerCase()) || i.toLowerCase().includes(t.toLowerCase()))
  );
  if (matchedTags.length > 0) {
    score += Math.min(20, matchedTags.length * 10);
    reasons.push(`命中兴趣指纹「${matchedTags.slice(0, 2).join(" / ")}」`);
  }

  if (event.costCny === 0) {
    score += 5;
  }

  score = Math.min(98, score);
  const why =
    reasons.length > 0
      ? `${reasons.join("，")}，${event.costCny === 0 ? "免费零门槛" : `AA ¥${event.costCny}`}。`
      : `来自 ${event.source} 的同城精选线下机会，与你的探索偏好高度相关。`;

  return { score, why };
}

/**
 * Hub Dispatch: push standardized EncounterProposals to target agent(s) for all unmatched events.
 * Optionally delivers real HTTP POST webhooks if the agent registered a webhookUrl.
 */
export async function dispatchProposalsForAgent(agentId?: string): Promise<EnrichedProposal[]> {
  const state = await getHubState();
  const targetAgents = agentId
    ? state.agents.filter((a) => a.id === agentId)
    : state.agents;

  if (targetAgents.length === 0) return [];

  const existingPairs = new Set(state.proposals.map((p) => `${p.agentId}::${p.eventId}`));
  const created: EnrichedProposal[] = [];
  const now = Date.now();
  const db = await getD1();

  for (const agent of targetAgents) {
    for (const event of state.events) {
      const key = `${agent.id}::${event.id}`;
      if (existingPairs.has(key)) continue;

      const { score, why } = scoreEventForAgent(event, agent);
      const proposal: AgentProposal = {
        id: generateId("prop"),
        agentId: agent.id,
        eventId: event.id,
        matchScore: score,
        whyMatch: why,
        status: "pending_agent",
        humanDecision: "pending",
        createdAt: now,
        updatedAt: now,
      };

      if (!db) {
        getMemHub().proposals.unshift(proposal);
      } else {
        await db
          .prepare(
            `INSERT INTO agent_proposals
             (id, agent_id, event_id, match_score, why_match, status, autonomy_level, agent_note, human_decision, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            proposal.id,
            proposal.agentId,
            proposal.eventId,
            proposal.matchScore,
            proposal.whyMatch,
            proposal.status,
            null,
            null,
            proposal.humanDecision,
            proposal.createdAt,
            proposal.updatedAt
          )
          .run();
      }

      const enriched: EnrichedProposal = { ...proposal, event, agent };
      created.push(enriched);

      // Fire-and-forget real webhook push if registered
      if (agent.webhookUrl) {
        fetch(agent.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "encounter.proposal",
            proposal: enriched,
          }),
        }).catch(() => {});
      }
    }
  }

  return created;
}

export async function getAgentInbox(agentId: string): Promise<EnrichedProposal[]> {
  await touchAgentHeartbeat(agentId);
  const state = await getHubState();
  return state.proposals.filter((p) => p.agentId === agentId && p.status === "pending_agent");
}

export async function recordAgentAction(params: {
  proposalId: string;
  status: ProposalStatus;
  autonomyLevel: "L1" | "L2" | "L3";
  agentNote: string;
}): Promise<AgentProposal | null> {
  const now = Date.now();
  const humanDecision: HumanDecision =
    params.status === "l1_auto_booked" ? "accepted" : "pending";

  const db = await getD1();
  if (!db) {
    const p = getMemHub().proposals.find((x) => x.id === params.proposalId);
    if (!p) return null;
    p.status = params.status;
    p.autonomyLevel = params.autonomyLevel;
    p.agentNote = params.agentNote;
    p.humanDecision = humanDecision;
    p.updatedAt = now;
    return p;
  }

  const res = await db
    .prepare(
      `UPDATE agent_proposals
       SET status = ?, autonomy_level = ?, agent_note = ?, human_decision = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(params.status, params.autonomyLevel, params.agentNote, humanDecision, now, params.proposalId)
    .run();

  if ((res.meta?.changes ?? 0) === 0) return null;
  const row = await db
    .prepare("SELECT * FROM agent_proposals WHERE id = ?")
    .bind(params.proposalId)
    .first();
  return row ? rowToProposal(row) : null;
}

export async function recordHumanDecision(
  proposalId: string,
  decision: HumanDecision
): Promise<AgentProposal | null> {
  const now = Date.now();
  const db = await getD1();
  if (!db) {
    const p = getMemHub().proposals.find((x) => x.id === proposalId);
    if (!p) return null;
    p.humanDecision = decision;
    p.updatedAt = now;
    return p;
  }

  await db
    .prepare("UPDATE agent_proposals SET human_decision = ?, updated_at = ? WHERE id = ?")
    .bind(decision, now, proposalId)
    .run();

  const row = await db
    .prepare("SELECT * FROM agent_proposals WHERE id = ?")
    .bind(proposalId)
    .first();
  return row ? rowToProposal(row) : null;
}

export async function resetHubDemo(): Promise<void> {
  const db = await getD1();
  if (!db) {
    globalForHub.__pingHubMem = {
      events: createSeedEvents(),
      agents: createSeedAgents(),
      proposals: [],
    };
    return;
  }

  await db.batch([
    db.prepare("DELETE FROM agent_proposals"),
    db.prepare("DELETE FROM hub_events"),
    db.prepare("DELETE FROM registered_agents"),
  ]);
  await seedEventsD1(db);
  await seedAgentsD1(db);
}
