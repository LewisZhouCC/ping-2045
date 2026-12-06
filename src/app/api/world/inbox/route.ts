import { NextResponse } from "next/server";
import { buildClaimUrl, getAuthenticatedUserId } from "@/lib/auth";
import { getAgentWorldInbox } from "@/lib/world-store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const cookieUserId = await getAuthenticatedUserId(req);
  const userId = cookieUserId || url.searchParams.get("userId")?.trim() || "";
  const since = Number(url.searchParams.get("since") || 0);

  if (!userId) {
    return NextResponse.json({ error: "missing userId" }, { status: 400 });
  }

  const inbox = await getAgentWorldInbox(userId, Number.isFinite(since) ? since : 0);

  const enrichedEncounters = await Promise.all(
    inbox.inboundEncounters.map(async (item) => ({
      ...item,
      encounterClaimUrl: await buildClaimUrl(
        url.origin,
        userId,
        `/events/${item.eventSlug}?encounter=${encodeURIComponent(item.encounterId)}`
      ),
    }))
  );

  const enrichedNotes = await Promise.all(
    inbox.inboundNotes.map(async (n) => ({
      ...n,
      encounterClaimUrl: await buildClaimUrl(
        url.origin,
        userId,
        `/events/${n.eventSlug}?encounter=${encodeURIComponent(n.encounterId)}`
      ),
    }))
  );

  return NextResponse.json({
    serverTime: inbox.serverTime,
    hasNew: inbox.hasNew,
    inboundEncounters: enrichedEncounters,
    inboundNotes: enrichedNotes,
  });
}
