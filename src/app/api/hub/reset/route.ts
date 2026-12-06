import { NextResponse } from "next/server";
import { resetHubDemo } from "@/lib/hub-store";

export async function POST() {
  await resetHubDemo();
  return NextResponse.json({ ok: true });
}
