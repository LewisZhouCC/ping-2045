import { NextResponse } from "next/server";
import { resetWorldDemo } from "@/lib/world-store";

export async function POST() {
  await resetWorldDemo();
  return NextResponse.json({ ok: true });
}
