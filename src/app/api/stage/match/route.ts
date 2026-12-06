import { NextResponse } from "next/server";
import {
  claimNextWaitingPair,
  commitAppointment,
  generateId,
  releasePairToWaiting,
} from "@/lib/store";
import { generateMatchAndCard } from "@/lib/llm";

export async function POST(req: Request) {
  let preferredUserId: string | undefined;
  try {
    const body = await req.json();
    if (body?.userId) preferredUserId = String(body.userId).trim();
  } catch {
    // empty body allowed
  }

  const pair = await claimNextWaitingPair(preferredUserId);
  if (!pair) {
    return NextResponse.json(
      { error: "场内暂时没有新的空闲猫猫了，可以点重置再逛一圈" },
      { status: 400 }
    );
  }

  const [a, b] = pair;
  try {
    const generated = await generateMatchAndCard(a, b);

    const meetingTime = process.env.NEXT_PUBLIC_EVENT_TIME || "今晚 20:45";
    const meetingSpot =
      process.env.NEXT_PUBLIC_EVENT_SPOT || "漕河泾 AI Hacker House · 门口咖啡吧台";

    const appointment = await commitAppointment(
      {
        id: generateId("apt"),
        userAId: a.id,
        userBId: b.id,
        userANickname: a.nickname,
        userBNickname: b.nickname,
        userAAppearance: a.appearance,
        userBAppearance: b.appearance,
        userATags: a.fingerprint.tags,
        userBTags: b.fingerprint.tags,
        dialogue: generated.dialogue,
        resonanceReason: generated.resonanceReason,
        icebreaker: generated.icebreaker,
        meetingTime,
        meetingSpot,
        secretCode: generated.secretCode,
        statusA: "pending",
        statusB: "pending",
        createdAt: Date.now(),
      },
      a.isSeed,
      b.isSeed
    );

    return NextResponse.json({ appointment });
  } catch (err) {
    // Roll back pair status if LLM/commit fails
    await releasePairToWaiting(a.id, b.id);
    console.error("[api/stage/match] error:", err);
    return NextResponse.json({ error: "撮合引擎异常" }, { status: 500 });
  }
}
