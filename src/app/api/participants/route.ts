import { NextResponse } from "next/server";
import { addParticipant, generateId } from "@/lib/store";
import { extractFingerprint, fetchUrlContext, isLiveLlmEnabled } from "@/lib/llm";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const nickname = String(body.nickname || "").trim().slice(0, 24);
    const appearance = String(body.appearance || "").trim().slice(0, 60);
    const rawBio = String(body.rawBio || "").trim().slice(0, 500);
    const sourceUrl = String(body.sourceUrl || "").trim().slice(0, 200);

    if (!nickname) {
      return NextResponse.json({ error: "请先填写你的昵称" }, { status: 400 });
    }
    if (!appearance) {
      return NextResponse.json({ error: "请填一句现场怎么一眼认出你" }, { status: 400 });
    }
    if (!rawBio && !sourceUrl) {
      return NextResponse.json({ error: "请至少填写一句话或一个公开链接" }, { status: 400 });
    }

    const urlExcerpt = await fetchUrlContext(sourceUrl);
    const fingerprint = await extractFingerprint(nickname, rawBio, urlExcerpt);

    const participant = await addParticipant({
      id: generateId("usr"),
      nickname,
      appearance,
      rawBio,
      sourceUrl: sourceUrl || undefined,
      sourceExcerpt: urlExcerpt ? urlExcerpt.slice(0, 300) : undefined,
      fingerprint,
      status: "waiting",
      isSeed: false,
      createdAt: Date.now(),
    });

    return NextResponse.json({
      participant,
      llmMode: isLiveLlmEnabled() ? "live" : "mock",
    });
  } catch (err) {
    console.error("[api/participants] error:", err);
    return NextResponse.json({ error: "入池失败，请稍后重试" }, { status: 500 });
  }
}
