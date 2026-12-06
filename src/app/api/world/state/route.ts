import { NextResponse } from "next/server";
import { getWorldMapState } from "@/lib/world-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId")?.trim() || null;
  const data = await getWorldMapState(userId);
  return NextResponse.json(data);
}
