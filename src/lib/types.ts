export interface Fingerprint {
  tags: string[]; // 3 granular, non-generic tags
  vibe: string; // concise vibe summary
  hiddenHook: string; // unexpected obsession, pain point, or quirk
}

export type ParticipantStatus = "waiting" | "matched" | "confirmed";

export interface Participant {
  id: string;
  nickname: string;
  appearance: string; // e.g. "黑卫衣 + 贴满贴纸的 Mac"
  rawBio: string;
  sourceUrl?: string;
  sourceExcerpt?: string;
  fingerprint: Fingerprint;
  status: ParticipantStatus;
  isSeed: boolean;
  createdAt: number;
}

export interface DialogueTurn {
  speaker: string; // e.g. "A 的 Agent"
  speakerId: string;
  text: string;
}

export type DecisionStatus = "pending" | "accepted" | "declined";

export interface Appointment {
  id: string;
  userAId: string;
  userBId: string;
  userANickname: string;
  userBNickname: string;
  userAAppearance: string;
  userBAppearance: string;
  userATags: string[];
  userBTags: string[];
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  meetingTime: string;
  meetingSpot: string;
  secretCode: string;
  statusA: DecisionStatus;
  statusB: DecisionStatus;
  createdAt: number;
}

export interface StoreData {
  participants: Participant[];
  appointments: Appointment[];
}

export interface PublicAppointmentView {
  id: string;
  meRole: "A" | "B";
  myDecision: DecisionStatus;
  peerDecision: DecisionStatus;
  isMutualConfirmed: boolean;
  peerNickname: string;
  peerTags: string[];
  peerAppearance: string | null; // revealed only when mutually confirmed
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  meetingTime: string;
  meetingSpot: string;
  secretCode: string | null; // revealed only when mutually confirmed
  createdAt: number;
}
