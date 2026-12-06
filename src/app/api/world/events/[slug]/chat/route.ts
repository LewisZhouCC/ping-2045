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
    const agentReason = body.agentReason ? String(body.agentReason).trim().slice(0, 200) : undefined;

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

    // Identify Host cat (configured HOST_USER_ID or earliest real human in this room)
    const configuredHostId = process.env.HOST_USER_ID?.trim() || "";
    const realHumansInRoom = detail.cats.filter((c) => !c.isSeed);
    const hostId =
      (configuredHostId && detail.cats.some((c) => c.id === configuredHostId)
        ? configuredHostId
        : realHumansInRoom.slice().sort((a, b) => a.createdAt - b.createdAt)[0]?.id) || "";

    // Sort candidates: Host first, then other REAL HUMAN players (!isSeed), then demo seed cats!
    const candidates = detail.cats
      .filter((c) => c.id !== userId)
      .sort((a, b) => {
        if (a.id === hostId) return -1;
        if (b.id === hostId) return 1;
        if (a.isSeed !== b.isSeed) return a.isSeed ? 1 : -1;
        return b.lastSeenAt - a.lastSeenAt;
      });
    if (candidates.length === 0) {
      return NextResponse.json({ error: "房间里暂时还没有其他猫猫" }, { status: 400 });
    }

    // Pick exact targetPeerId chosen by client Agent / user; otherwise pick unchatted Host -> unchatted real human -> seed!
    let peer = targetPeerId ? candidates.find((c) => c.id === targetPeerId) : undefined;
    if (!peer) {
      const chattedPeerIds = new Set(
        detail.encounters
          .filter((e) => e.userA.id === userId || e.userB.id === userId)
          .map((e) => (e.userA.id === userId ? e.userB.id : e.userA.id))
      );
      peer =
        candidates.find((c) => c.id === hostId && !chattedPeerIds.has(c.id)) ||
        candidates.find((c) => !c.isSeed && !chattedPeerIds.has(c.id)) ||
        candidates.find((c) => !chattedPeerIds.has(c.id)) ||
        candidates[0];
    }

    const generated = await generateWorldEncounter(detail.event, me, peer, agentReason);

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
    const encounterClaimUrl = await buildClaimUrl(
      url.origin,
      userId,
      `/events/${slug}?encounter=${encodeURIComponent(encounter.id)}`
    );
    return NextResponse.json({
      encounter,
      peerIsRealHuman: !peer.isSeed,
      peerSpotTrait: peer.catConfig.spotTrait || null,
      mySpotTrait: me.catConfig.spotTrait || null,
      roomUrl: `${url.origin}/events/${slug}`,
      encounterClaimUrl,
      claimUrl: encounterClaimUrl,
    });
  } catch (err) {
    console.error("[api/world/events/chat] error:", err);
    return NextResponse.json({ error: "猫猫搭话失败，请稍后重试" }, { status: 500 });
  }
}
