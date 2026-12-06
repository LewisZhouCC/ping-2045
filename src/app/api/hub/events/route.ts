import { NextResponse } from "next/server";
import { createHubEvent } from "@/lib/hub-store";
import type { EventSource } from "@/lib/hub-types";

const SAMPLE_INCOMING_EVENTS = [
  {
    source: "luma" as EventSource,
    title: "AI Agent 协议夜谈 · 漕河泾闭门局",
    lens: "hackathon",
    timeLabel: "周三 19:30 - 21:30",
    startIso: "20261209T193000",
    location: "漕河泾现代服务业园区 B 座",
    district: "漕河泾",
    costCny: 0,
    tags: ["Agent社交", "MCP协议", "漕河泾", "闭门讨论"],
    summary: "Luma 刚刚新发布的 15 人小规模技术夜谈，只聊真实跑起来的 Agent 协议。",
    spotsLeft: 3,
    hasPlayground: false,
  },
  {
    source: "quyundong" as EventSource,
    title: "漕河泾周二晚 20:30 匹克球新手局（缺 2 人）",
    lens: "sports",
    timeLabel: "周二 20:30 - 22:00",
    startIso: "20261208T203000",
    location: "漕河泾运动公园室内馆",
    district: "漕河泾",
    costCny: 55,
    tags: ["匹克球", "夜场流汗", "漕河泾", "羽毛球"],
    summary: "趣运动实时抓取：提供球拍，下班直接来出汗，AA ¥55。",
    spotsLeft: 2,
    hasPlayground: false,
  },
];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body?.title) {
      const slug =
        String(body.slug || body.title)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || `evt-${Date.now().toString(36)}`;
      const created = await createHubEvent({
        slug: `${slug}-${Date.now().toString(36).slice(-3)}`,
        source: (body.source || "host_direct") as EventSource,
        title: String(body.title).slice(0, 80),
        lens: String(body.lens || "salon"),
        timeLabel: String(body.timeLabel || "本周晚间 20:00"),
        startIso: String(body.startIso || "20261210T200000"),
        location: String(body.location || "漕河泾园区"),
        district: String(body.district || "漕河泾"),
        costCny: Number(body.costCny || 0),
        tags: Array.isArray(body.tags) ? body.tags.map(String) : ["线下活动", "漕河泾"],
        summary: String(body.summary || "活动方新接入的线下聚会机会。"),
        spotsLeft: Number(body.spotsLeft || 4),
        hasPlayground: false,
      });
      return NextResponse.json({ event: created });
    }

    const pick = SAMPLE_INCOMING_EVENTS[Math.floor(Math.random() * SAMPLE_INCOMING_EVENTS.length)];
    const created = await createHubEvent({
      ...pick,
      slug: `live-${Date.now().toString(36)}`,
    });
    return NextResponse.json({ event: created });
  } catch (err) {
    console.error("[api/hub/events] error:", err);
    return NextResponse.json({ error: "注入活动失败" }, { status: 500 });
  }
}
