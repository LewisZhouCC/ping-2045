import { NextResponse } from "next/server";
import { buildClaimUrl } from "@/lib/auth";
import { getAuthHandoffUser } from "@/lib/world-store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id")?.trim() || "";
  const returnTo = url.searchParams.get("returnTo") || "/events/ship-it-sunday";

  if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    return NextResponse.json({ error: "invalid handoff id" }, { status: 400 });
  }

  const user = await getAuthHandoffUser(id);
  if (!user) {
    return NextResponse.json({ status: "pending" });
  }

  const claimUrl = await buildClaimUrl(url.origin, user.id, returnTo);
  return NextResponse.json({
    status: "authorized",
    user,
    claimUrl,
  });
}
