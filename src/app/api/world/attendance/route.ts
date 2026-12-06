import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { setRoomAttendance } from "@/lib/world-store";
import type { AttendanceState } from "@/lib/world-types";

export async function POST(req: Request) {
  try {
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json();
    const userId = cookieUserId || String(body.userId || "").trim();
    const eventId = String(body.eventId || "").trim();
    const state = String(body.state || "") as AttendanceState;

    if (!userId || !eventId || !["joined", "declined", "proposed_l2", "skipped_l3"].includes(state)) {
      return NextResponse.json({ error: "invalid attendance payload" }, { status: 400 });
    }

    const updated = await setRoomAttendance({
      eventId,
      userId,
      state,
      agentNote: state === "joined" ? "你已确认赴约，猫猫已进场" : "已离开房间",
    });

    return NextResponse.json({ attendance: updated });
  } catch (err) {
    console.error("[api/world/attendance] error:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
