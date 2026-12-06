import { NextResponse } from "next/server";
import { dispatchProposalsForAgent, recordAgentAction } from "@/lib/hub-store";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const agentId = body?.agentId ? String(body.agentId) : undefined;
    const simulateDemoAgent = Boolean(body?.simulateDemoAgent);

    const created = await dispatchProposalsForAgent(agentId);

    // Optional built-in simulation for the default demo agent when user clicks directly in browser
    if (simulateDemoAgent) {
      for (const p of created) {
        if (p.agentId !== "agt_lewis_demo") continue;
        // Simulate local calendar gate: Saturday afternoon (film walk) has conflict -> L3 silent drop
        if (p.event.lens === "photo" || p.event.timeLabel.includes("周六")) {
          await recordAgentAction({
            proposalId: p.id,
            status: "l3_silent_skip",
            autonomyLevel: "L3",
            agentNote: "本地日历检测到周六下午已有安排，且不在常驻区 → 静默丢弃，人类零打扰。",
          });
        } else if (p.event.costCny <= p.agent.autoBookMaxCny && p.matchScore >= 85) {
          await recordAgentAction({
            proposalId: p.id,
            status: "l1_auto_booked",
            autonomyLevel: "L1",
            agentNote: `免费且高度命中(${p.matchScore}%)，本地日历空闲 → 已自动报名并写入日历（Opt-out，不去再取消）。`,
          });
        } else {
          await recordAgentAction({
            proposalId: p.id,
            status: "l2_need_confirm",
            autonomyLevel: "L2",
            agentNote: `本地日历空闲，费用 ¥${p.event.costCny} 超出免打扰直订额度 → 已预锁信息并向人类弹出二选一赴约卡。`,
          });
        }
      }
    }

    return NextResponse.json({
      dispatchedCount: created.length,
      proposals: created,
    });
  } catch (err) {
    console.error("[api/hub/dispatch] error:", err);
    return NextResponse.json({ error: "Hub 推送失败" }, { status: 500 });
  }
}
