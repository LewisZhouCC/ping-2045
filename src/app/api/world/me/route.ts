import { NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { updateWorldUserCustomization } from "@/lib/world-store";

export async function PATCH(req: Request) {
  try {
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json();
    const userId = cookieUserId || String(body.userId || "").trim();
    if (!userId) {
      return NextResponse.json({ error: "missing userId" }, { status: 400 });
    }

    const updated = await updateWorldUserCustomization(userId, {
      catConfig: body.catConfig,
      nickname: body.nickname,
    });
    if (!updated) {
      return NextResponse.json({ error: "user not found" }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("[api/world/me] error:", err);
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
  }
}
