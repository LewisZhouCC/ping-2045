import { NextResponse } from "next/server";
import { getRoomDetailBySlug } from "@/lib/world-store";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId")?.trim() || null;

  const detail = await getRoomDetailBySlug(slug, userId);
  if (!detail) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }

  return NextResponse.json(detail);
}
