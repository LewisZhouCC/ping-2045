import { NextResponse } from "next/server";
import { getAgentInbox } from "@/lib/hub-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get("agentId")?.trim();
  if (!agentId) {
    return NextResponse.json({ error: "missing agentId" }, { status: 400 });
  }

  const proposals = await getAgentInbox(agentId);
  return NextResponse.json({
    agentId,
    pendingCount: proposals.length,
    proposals,
  });
}
