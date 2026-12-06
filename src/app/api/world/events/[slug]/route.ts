import { NextResponse } from "next/server";
import { getAuthenticatedUserId, isGitHubOAuthConfigured } from "@/lib/auth";
import { getRoomDetailBySlug } from "@/lib/world-store";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const cookieUserId = await getAuthenticatedUserId(req);
  const userId = cookieUserId || searchParams.get("userId")?.trim() || null;

  const detail = await getRoomDetailBySlug(slug, userId);
  if (!detail) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...detail,
    cats: detail.cats.map((c) => ({
      ...c,
      isRealHuman: !c.isSeed,
    })),
    oauthConfigured: isGitHubOAuthConfigured(),
  });
}
