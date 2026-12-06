import { NextResponse } from "next/server";
import { roamNeighborhoodForUser } from "@/lib/world-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || "").trim();
    if (!userId) {
      return NextResponse.json({ error: "请先领养你的数字猫猫" }, { status: 400 });
    }

    const attendances = await roamNeighborhoodForUser(userId);
    return NextResponse.json({ attendances });
  } catch (err) {
    console.error("[api/world/roam] error:", err);
    return NextResponse.json({ error: "猫猫巡游失败" }, { status: 500 });
  }
}
