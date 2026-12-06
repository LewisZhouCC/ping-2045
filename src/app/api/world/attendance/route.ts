import { NextResponse } from "next/server";
import { buildClaimUrl, getAuthenticatedUserId } from "@/lib/auth";
import { resolveEventIdBySlugOrId, setRoomAttendance } from "@/lib/world-store";
import type { AttendanceState } from "@/lib/world-types";

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json();
    const userId = cookieUserId || String(body.userId || "").trim();
    const rawEventRef = String(body.eventId || body.eventSlug || "").trim();
    const state = String(body.state || "joined") as AttendanceState;

    if (
      !userId ||
      !rawEventRef ||
      !["joined", "declined", "proposed_l2", "skipped_l3"].includes(state)
    ) {
      return NextResponse.json({ error: "invalid attendance payload" }, { status: 400 });
    }

    const resolved = await resolveEventIdBySlugOrId(rawEventRef);
    if (!resolved) {
      return NextResponse.json({ error: "未找到对应活动房间" }, { status: 404 });
    }

    const updated = await setRoomAttendance({
      eventId: resolved.id,
      userId,
      state,
      agentNote: state === "joined" ? "你已确认赴约，猫猫已进场" : "已离开房间",
    });

    const claimUrl = await buildClaimUrl(url.origin, userId, `/events/${resolved.slug}`);
    return NextResponse.json({
      attendance: updated,
      roomUrl: `${url.origin}/events/${resolved.slug}`,
      claimUrl,
    });
  } catch (err) {
    console.error("[api/world/attendance] error:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
