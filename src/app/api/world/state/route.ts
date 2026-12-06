import { NextResponse } from "next/server";
import { getAuthenticatedUserId, isGitHubOAuthConfigured } from "@/lib/auth";
import { getWorldMapState } from "@/lib/world-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cookieUserId = await getAuthenticatedUserId(req);
  const userId = cookieUserId || searchParams.get("userId")?.trim() || null;
  const data = await getWorldMapState(userId);
  return NextResponse.json({
    ...data,
    oauthConfigured: isGitHubOAuthConfigured(),
    authSource: cookieUserId ? "cookie" : userId ? "client" : null,
  });
}
