import { NextResponse } from "next/server";
import { registerAgent } from "@/lib/hub-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ownerName = String(body.ownerName || "").trim().slice(0, 32);
    const agentName = String(body.agentName || `${ownerName} 的 Personal Agent`).trim().slice(0, 60);
    const homeDistrict = String(body.homeDistrict || "漕河泾").trim().slice(0, 32);
    const interests = Array.isArray(body.interests)
      ? body.interests.map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 8)
      : ["Agent社交", "手搓原型", "羽毛球"];
    const autoBookMaxCny = Number(body.autoBookMaxCny ?? 0);
    const webhookUrl = body.webhookUrl ? String(body.webhookUrl).trim() : undefined;
    const id = body.id ? String(body.id).trim() : undefined;

    if (!ownerName) {
      return NextResponse.json({ error: "ownerName is required" }, { status: 400 });
    }

    const agent = await registerAgent({
      id,
      ownerName,
      agentName,
      homeDistrict,
      interests,
      autoBookMaxCny: Number.isFinite(autoBookMaxCny) ? autoBookMaxCny : 0,
      webhookUrl,
    });

    const { origin } = new URL(req.url);
    return NextResponse.json({
      agent,
      inboxUrl: `${origin}/api/agent/inbox?agentId=${agent.id}`,
    });
  } catch (err) {
    console.error("[api/agent/register] error:", err);
    return NextResponse.json({ error: "Agent 注册失败" }, { status: 500 });
  }
}
