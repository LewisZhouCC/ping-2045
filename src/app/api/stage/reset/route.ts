import { NextResponse } from "next/server";
import { resetDemoStore } from "@/lib/store";

export async function POST(req: Request) {
  let keepHumans = false;
  try {
    const body = await req.json();
    keepHumans = Boolean(body?.keepHumans);
  } catch {
    // empty body is fine
  }
  const fresh = await resetDemoStore(keepHumans);
  return NextResponse.json({
    ok: true,
    participantsCount: fresh.participants.length,
  });
}
