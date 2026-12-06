import { NextResponse } from "next/server";
import { respondToAppointment } from "@/lib/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const userId = String(body.userId || "");
    const decision = body.decision;

    if (!userId || (decision !== "accepted" && decision !== "declined")) {
      return NextResponse.json({ error: "invalid payload" }, { status: 400 });
    }

    const updated = await respondToAppointment(id, userId, decision);
    if (!updated) {
      return NextResponse.json({ error: "appointment not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, appointment: updated });
  } catch (err) {
    console.error("[api/appointments/respond] error:", err);
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
