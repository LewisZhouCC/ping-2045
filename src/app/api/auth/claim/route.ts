import { NextResponse } from "next/server";
import { buildSessionCookieHeader, verifySessionToken } from "@/lib/auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token")?.trim();
  const returnTo = url.searchParams.get("returnTo") || "/";
  const safeReturnTo = returnTo.startsWith("/") ? returnTo : "/";
  const isSecure = url.protocol === "https:";

  const userId = await verifySessionToken(token);
  if (!userId || !token) {
    return NextResponse.redirect(new URL(`${safeReturnTo}?auth_error=invalid_claim`, url.origin));
  }

  const res = NextResponse.redirect(new URL(safeReturnTo, url.origin));
  res.headers.append("Set-Cookie", buildSessionCookieHeader(token, isSecure));
  return res;
}
