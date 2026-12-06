import { NextResponse } from "next/server";
import { buildClaimUrl, getAuthenticatedUserId } from "@/lib/auth";
import { generateWorldEncounter } from "@/lib/llm";
import {
  getRoomDetailBySlug,
  saveWorldEncounter,
  setRoomAttendance,
} from "@/lib/world-store";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json().catch(() => ({}));
    const userId = cookieUserId || String(body.userId || "").trim();
    const targetPeerId = body.targetPeerId ? String(body.targetPeerId).trim() : undefined;

    if (!userId) {
      return NextResponse.json({ error: "请先领养你的猫猫" }, { status: 400 });
    }

    let detail = await getRoomDetailBySlug(slug, userId);
    if (!detail) {
      return NextResponse.json({ error: "未找到该活动房间" }, { status: 404 });
    }

    const me = detail.me;
    if (!me) {
      return NextResponse.json({ error: "当前猫猫身份已失效，请重新领养" }, { status: 404 });
    }

    // Ensure user's cat automatically enters the room when they initiate a chat here!
    if (detail.myAttendance?.state !== "joined") {
      await setRoomAttendance({
        eventId: detail.event.id,
        userId,
        state: "joined",
        autonomyLevel: "L1",
        whyMatch: "主动推门进入房间交朋友",
      });
      detail = (await getRoomDetailBySlug(slug, userId))!;
    }

    const candidates = detail.cats.filter((c) => c.id !== userId);
    if (candidates.length === 0) {
      return NextResponse.json({ error: "房间里暂时还没有其他猫猫" }, { status: 400 });
    }

    // Pick exact clicked peer cat if specified; otherwise pick a peer user hasn't chatted with yet
    let peer = targetPeerId ? candidates.find((c) => c.id === targetPeerId) : undefined;
    if (!peer) {
      const chattedPeerIds = new Set(
        detail.encounters
          .filter((e) => e.userA.id === userId || e.userB.id === userId)
          .map((e) => (e.userA.id === userId ? e.userB.id : e.userA.id))
      );
      peer = candidates.find((c) => !chattedPeerIds.has(c.id)) || candidates[0];
    }

    const generated = await generateWorldEncounter(detail.event, me, peer);

    const encounter = await saveWorldEncounter({
      eventId: detail.event.id,
      userA: me,
      userB: peer,
      dialogue: generated.dialogue,
      resonanceReason: generated.resonanceReason,
      icebreaker: generated.icebreaker,
      meetingTime: detail.event.timeLabel,
      meetingSpot: detail.event.location,
      secretCode: generated.secretCode,
    });

    const url = new URL(req.url);
    const claimUrl = await buildClaimUrl(url.origin, userId, `/events/${slug}`);
    return NextResponse.json({
      encounter,
      roomUrl: `${url.origin}/events/${slug}`,
      claimUrl,
    });
  } catch (err) {
    console.error("[api/world/events/chat] error:", err);
    return NextResponse.json({ error: "猫猫搭话失败，请稍后重试" }, { status: 500 });
  }
}
