import { NextResponse } from "next/server";
import { recordAgentAction, recordHumanDecision } from "@/lib/hub-store";
import type { HumanDecision, ProposalStatus } from "@/lib/hub-types";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    // Human action on L1 (cancel opt-out) or L2 (accept / decline)
    if (body.humanDecision) {
      const updated = await recordHumanDecision(id, body.humanDecision as HumanDecision);
      if (!updated) return NextResponse.json({ error: "proposal not found" }, { status: 404 });
      return NextResponse.json({ ok: true, proposal: updated });
    }

    // Personal Agent local gate action
    const status = body.status as ProposalStatus;
    const autonomyLevel = body.autonomyLevel as "L1" | "L2" | "L3";
    const agentNote = String(body.agentNote || "").slice(0, 200);

    if (
      !["l1_auto_booked", "l2_need_confirm", "l3_silent_skip"].includes(status) ||
      !["L1", "L2", "L3"].includes(autonomyLevel)
    ) {
      return NextResponse.json({ error: "invalid agent action payload" }, { status: 400 });
    }

    const updated = await recordAgentAction({
      proposalId: id,
      status,
      autonomyLevel,
      agentNote,
    });
    if (!updated) return NextResponse.json({ error: "proposal not found" }, { status: 404 });

    return NextResponse.json({ ok: true, proposal: updated });
  } catch (err) {
    console.error("[api/agent/proposals/act] error:", err);
    return NextResponse.json({ error: "更新提案状态失败" }, { status: 500 });
  }
}
