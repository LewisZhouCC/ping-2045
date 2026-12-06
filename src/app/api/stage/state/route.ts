import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { isLiveLlmEnabled } from "@/lib/llm";

export async function GET() {
  const store = await getStore();
  return NextResponse.json({
    participants: store.participants,
    appointments: store.appointments,
    llmMode: isLiveLlmEnabled() ? "live" : "mock",
  });
}
