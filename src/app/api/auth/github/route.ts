import { NextResponse } from "next/server";
import { getGitHubOAuthCredentials } from "@/lib/auth";

export async function GET(req: Request) {
  const { clientId } = getGitHubOAuthCredentials();
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("returnTo") || "/";
  const safeReturnTo = returnTo.startsWith("/") ? returnTo : "/";
  const rawHandoff = url.searchParams.get("handoff")?.trim() || "";
  const handoff = /^[A-Za-z0-9_-]{8,64}$/.test(rawHandoff) ? rawHandoff : "";

  if (!clientId) {
    return NextResponse.redirect(
      new URL(`${safeReturnTo}?auth_error=oauth_not_configured`, url.origin)
    );
  }

  const state = crypto.randomUUID().replace(/-/g, "");
  const isSecure = url.protocol === "https:";
  const redirectUri = `${url.origin}/api/auth/github/callback`;

  const ghAuthorize = new URL("https://github.com/login/oauth/authorize");
  ghAuthorize.searchParams.set("client_id", clientId);
  ghAuthorize.searchParams.set("redirect_uri", redirectUri);
  ghAuthorize.searchParams.set("scope", "read:user");
  ghAuthorize.searchParams.set("state", state);

  const res = NextResponse.redirect(ghAuthorize.toString());
  res.headers.append(
    "Set-Cookie",
    `mewt_oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${
      isSecure ? "; Secure" : ""
    }`
  );
  res.headers.append(
    "Set-Cookie",
    `mewt_oauth_return=${encodeURIComponent(safeReturnTo)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${
      isSecure ? "; Secure" : ""
    }`
  );
  if (handoff) {
    res.headers.append(
      "Set-Cookie",
      `mewt_oauth_handoff=${handoff}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${
        isSecure ? "; Secure" : ""
      }`
    );
  }
  return res;
}
