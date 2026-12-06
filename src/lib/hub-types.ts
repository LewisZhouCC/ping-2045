export type EventSource = "luma" | "quyundong" | "host_direct" | "community_crawl";

export interface HubEvent {
  id: string;
  slug: string;
  source: EventSource;
  title: string;
  lens: string; // hackathon | sports | salon | photo
  timeLabel: string;
  startIso: string; // e.g. 20261206T204500
  location: string;
  district: string; // e.g. 漕河泾 / 徐汇 / 安福路
  costCny: number;
  tags: string[];
  summary: string;
  spotsLeft: number;
  hasPlayground: boolean;
  createdAt: number;
}

export interface RegisteredAgent {
  id: string;
  ownerName: string;
  agentName: string;
  homeDistrict: string;
  interests: string[];
  autoBookMaxCny: number; // L1 threshold: cost <= autoBookMaxCny can be auto-booked (Opt-out)
  webhookUrl?: string;
  lastSeenAt: number;
  createdAt: number;
}

export type ProposalStatus =
  | "pending_agent" // dispatched to agent inbox, waiting for agent local gate
  | "l1_auto_booked" // agent auto-booked & wrote calendar (Opt-out)
  | "l2_need_confirm" // agent pre-filled and sent 2-choice card to human
  | "l3_silent_skip"; // agent silently dropped (calendar conflict / too far), zero human noise

export type HumanDecision = "pending" | "accepted" | "cancelled" | "declined";

export interface AgentProposal {
  id: string;
  agentId: string;
  eventId: string;
  matchScore: number;
  whyMatch: string;
  status: ProposalStatus;
  autonomyLevel?: "L1" | "L2" | "L3";
  agentNote?: string;
  humanDecision: HumanDecision;
  createdAt: number;
  updatedAt: number;
}

export interface EnrichedProposal extends AgentProposal {
  event: HubEvent;
  agent: RegisteredAgent;
}
