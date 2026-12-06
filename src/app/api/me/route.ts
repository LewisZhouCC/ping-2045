import { NextResponse } from "next/server";
import { getActiveAppointmentForUser, getParticipant, getWaitingCount } from "@/lib/store";
import type { PublicAppointmentView } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "missing id" }, { status: 400 });
  }

  const participant = await getParticipant(id);
  if (!participant) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const [waitingCount, appt] = await Promise.all([
    getWaitingCount(),
    getActiveAppointmentForUser(id),
  ]);

  let appointmentView: PublicAppointmentView | null = null;
  if (appt) {
    const isA = appt.userAId === id;
    const myDecision = isA ? appt.statusA : appt.statusB;
    const peerDecision = isA ? appt.statusB : appt.statusA;
    const isMutualConfirmed = appt.statusA === "accepted" && appt.statusB === "accepted";

    appointmentView = {
      id: appt.id,
      meRole: isA ? "A" : "B",
      myDecision,
      peerDecision,
      isMutualConfirmed,
      peerNickname: isA ? appt.userBNickname : appt.userANickname,
      peerTags: isA ? appt.userBTags : appt.userATags,
      peerAppearance: isMutualConfirmed
        ? isA
          ? appt.userBAppearance
          : appt.userAAppearance
        : null,
      dialogue: appt.dialogue,
      resonanceReason: appt.resonanceReason,
      icebreaker: appt.icebreaker,
      meetingTime: appt.meetingTime,
      meetingSpot: appt.meetingSpot,
      secretCode: isMutualConfirmed ? appt.secretCode : null,
      createdAt: appt.createdAt,
    };
  }

  return NextResponse.json({
    participant,
    waitingCount,
    appointment: appointmentView,
  });
}
