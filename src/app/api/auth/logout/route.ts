import { NextResponse } from "next/server";
import { buildClearSessionCookieHeader } from "@/lib/auth";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const isSecure = url.protocol === "https:";
  const res = NextResponse.json({ ok: true });
  res.headers.append("Set-Cookie", buildClearSessionCookieHeader(isSecure));
  return res;
}
