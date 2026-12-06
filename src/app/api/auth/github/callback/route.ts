import { NextResponse } from "next/server";
import {
  buildSessionCookieHeader,
  getAuthenticatedUserId,
  getGitHubOAuthCredentials,
  parseCookieHeader,
  signSessionToken,
} from "@/lib/auth";
import { extractFingerprint } from "@/lib/llm";
import { saveAuthHandoff, upsertWorldUser } from "@/lib/world-store";

interface GitHubUser {
  id: number;
  login: string;
  name?: string | null;
  bio?: string | null;
  location?: string | null;
  html_url?: string;
}

interface GitHubRepo {
  name: string;
  description?: string | null;
  language?: string | null;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const isSecure = url.protocol === "https:";

  const cookies = parseCookieHeader(req.headers.get("cookie"));
  const savedState = cookies["mewt_oauth_state"];
  const handoff = cookies["mewt_oauth_handoff"] || "";
  const returnTo = cookies["mewt_oauth_return"]?.startsWith("/")
    ? cookies["mewt_oauth_return"]
    : "/";

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL(`${returnTo}?auth_error=invalid_state`, url.origin));
  }

  const { clientId, clientSecret } = getGitHubOAuthCredentials();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(`${returnTo}?auth_error=oauth_not_configured`, url.origin)
    );
  }

  try {
    // 1. Exchange code for user's OAuth access_token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "mewt-world/1.0",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${url.origin}/api/auth/github/callback`,
      }),
    });

    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL(`${returnTo}?auth_error=token_failed`, url.origin));
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "mewt-world/1.0",
    };

    // 2. Fetch authenticated GitHub profile & public repos
    const [uRes, rRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers: ghHeaders }),
      fetch(
        "https://api.github.com/user/repos?visibility=public&affiliation=owner&sort=updated&per_page=6",
        { headers: ghHeaders }
      ),
    ]);

    if (!uRes.ok) {
      return NextResponse.redirect(new URL(`${returnTo}?auth_error=profile_failed`, url.origin));
    }

    const user = (await uRes.json()) as GitHubUser;
    const repos = rRes.ok ? ((await rRes.json()) as GitHubRepo[]) : [];

    const displayName = user.name?.trim() || user.login;
    const languages = Array.from(
      new Set((Array.isArray(repos) ? repos : []).map((r) => r.language).filter((x): x is string => Boolean(x)))
    ).slice(0, 4);
    const repoSummary = (Array.isArray(repos) ? repos : [])
      .map((r) => `${r.name}${r.language ? `(${r.language})` : ""}: ${r.description || ""}`)
      .join(" | ");
    const rawBio = [
      user.bio || "",
      languages.length > 0 ? `常用语言: ${languages.join(", ")}` : "",
      user.location ? `所在地: ${user.location}` : "",
    ]
      .filter(Boolean)
      .join("；");

    // 3. Extract fingerprint via LLM & upsert tenant user in D1
    const fingerprint = await extractFingerprint(
      displayName,
      rawBio || `GitHub @${user.login}`,
      repoSummary
    );

    // If the user already has a standalone cat session in this browser (e.g. created via Agent claimUrl),
    // upgrade that cat in-place with GitHub profile & repos so attendances/encounters/spotTrait stay intact!
    const existingSessionUid = await getAuthenticatedUserId(req);
    const userId =
      existingSessionUid && !existingSessionUid.startsWith("usr_gh_")
        ? existingSessionUid
        : `usr_gh_${user.login.toLowerCase()}`;
    await upsertWorldUser({
      id: userId,
      nickname: displayName,
      githubUsername: user.login,
      sourceUrl: user.html_url || `https://github.com/${user.login}`,
      repos: (Array.isArray(repos) ? repos : []).slice(0, 5).map((r) => r.name),
      rawBio: rawBio || `GitHub @${user.login}`,
      fingerprint,
    });

    const hasValidHandoff = Boolean(handoff && /^[A-Za-z0-9_-]{8,64}$/.test(handoff));
    if (hasValidHandoff) {
      await saveAuthHandoff(handoff, userId);
    }

    // 4. Issue signed HttpOnly session cookie
    // If initiated by a local CLI/Personal Agent (handoff), land on the clean receipt page
    // telling the user to return to their Agent instead of hijacking them into the web app!
    const signed = await signSessionToken(userId);
    const redirectTarget = hasValidHandoff
      ? new URL(
          `/auth/handoff-done?nickname=${encodeURIComponent(
            displayName
          )}&returnTo=${encodeURIComponent(returnTo)}`,
          url.origin
        )
      : new URL(returnTo, url.origin);
    const res = NextResponse.redirect(redirectTarget);
    res.headers.append("Set-Cookie", buildSessionCookieHeader(signed, isSecure));
    res.headers.append(
      "Set-Cookie",
      `mewt_oauth_state=; Path=/; HttpOnly; Max-Age=0${isSecure ? "; Secure" : ""}`
    );
    res.headers.append(
      "Set-Cookie",
      `mewt_oauth_return=; Path=/; HttpOnly; Max-Age=0${isSecure ? "; Secure" : ""}`
    );
    res.headers.append(
      "Set-Cookie",
      `mewt_oauth_handoff=; Path=/; HttpOnly; Max-Age=0${isSecure ? "; Secure" : ""}`
    );
    return res;
  } catch (err) {
    console.error("[api/auth/github/callback] error:", err);
    return NextResponse.redirect(new URL(`${returnTo}?auth_error=server_error`, url.origin));
  }
}
