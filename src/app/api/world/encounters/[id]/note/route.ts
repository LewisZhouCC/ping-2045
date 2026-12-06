import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { addEncounterNote } from "@/lib/world-store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json();
    const userId = cookieUserId || String(body.userId || "").trim();
    const note = String(body.note || "").trim().slice(0, 140);

    if (!userId || !note) {
      return NextResponse.json({ error: "请填写要让猫猫捎去的话" }, { status: 400 });
    }

    const result = await addEncounterNote({
      encounterId: id,
      senderId: userId,
      note,
    });

    if (!result) {
      return NextResponse.json({ error: "未找到对应的建联记录或无权限发送" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[api/world/encounters/note] error:", err);
    return NextResponse.json({ error: "猫猫传话失败，请稍后重试" }, { status: 500 });
  }
}
