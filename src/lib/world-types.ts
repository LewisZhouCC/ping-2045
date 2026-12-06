import type { CatAccessory } from "@/components/CatAvatar";
import type { DialogueTurn, Fingerprint } from "./types";

export type EventSource = "luma" | "quyundong" | "host_direct" | "community_crawl";
export type VenueType = "hackathon" | "sports" | "salon" | "photo";

export interface CatConfig {
  coatIndex?: number;
  accessory?: CatAccessory;
  spotTrait?: string;
}

export interface WorldUser {
  id: string;
  nickname: string;
  catConfig: CatConfig;
  githubUsername?: string;
  sourceUrl?: string;
  repos: string[];
  rawBio: string;
  fingerprint: Fingerprint;
  homeDistrict: string;
  autoBookMaxCny: number;
  isSeed: boolean;
  lastSeenAt: number;
  createdAt: number;
}

export interface WorldEvent {
  id: string;
  slug: string;
  source: EventSource;
  title: string;
  lens: string;
  venueType: VenueType;
  timeLabel: string;
  startIso: string;
  location: string;
  district: string;
  costCny: number;
  spotsLeft: number;
  coverUrl: string;
  summary: string;
  tags: string[];
  createdAt: number;
}

export type AttendanceState =
  | "joined" // Cat is physically inside this room!
  | "proposed_l2" // Cat is at the doorway waiting for human confirmation (e.g. paid event)
  | "skipped_l3" // Silently skipped due to local calendar conflict
  | "pending_agent" // Dispatched to external CLI / Personal Agent inbox
  | "declined"; // User declined or left room

export interface WorldAttendance {
  id: string;
  eventId: string;
  userId: string;
  state: AttendanceState;
  autonomyLevel?: "L1" | "L2" | "L3";
  matchScore: number;
  whyMatch: string;
  agentNote: string;
  createdAt: number;
  updatedAt: number;
}

export interface EncounterNote {
  id: string;
  encounterId: string;
  senderId: string;
  senderNickname: string;
  recipientId: string;
  eventSlug: string;
  note: string;
  createdAt: number;
}

export interface WorldEncounter {
  id: string;
  eventId: string;
  userA: WorldUser;
  userB: WorldUser;
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  meetingTime: string;
  meetingSpot: string;
  secretCode: string;
  notes?: EncounterNote[];
  createdAt: number;
}

export interface WorldEventView extends WorldEvent {
  joinedCats: WorldUser[];
  myAttendance: WorldAttendance | null;
}

export interface WorldUserProfile extends WorldUser {
  joinedEvents: Array<{
    id: string;
    slug: string;
    title: string;
    venueType: VenueType;
    timeLabel: string;
    location: string;
  }>;
}
