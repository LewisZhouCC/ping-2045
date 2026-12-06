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

  const configuredHostId = process.env.HOST_USER_ID?.trim() || "";
  const realHumans = detail.cats.filter((c) => !c.isSeed);
  const hostId =
    (configuredHostId && detail.cats.some((c) => c.id === configuredHostId)
      ? configuredHostId
      : realHumans.slice().sort((a, b) => a.createdAt - b.createdAt)[0]?.id) || "";

  const sortedCats = [...detail.cats]
    .sort((a, b) => {
      if (a.id === hostId) return -1;
      if (b.id === hostId) return 1;
      if (a.isSeed !== b.isSeed) return a.isSeed ? 1 : -1;
      return b.lastSeenAt - a.lastSeenAt;
    })
    .map((c) => ({
      ...c,
      isRealHuman: !c.isSeed,
      isHost: Boolean(hostId && c.id === hostId),
    }));

  return NextResponse.json({
    ...detail,
    cats: sortedCats,
    oauthConfigured: isGitHubOAuthConfigured(),
  });
}
