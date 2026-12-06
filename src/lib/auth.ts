const SESSION_COOKIE = "mewt_session";

export function getGitHubOAuthCredentials(): {
  clientId: string;
  clientSecret: string;
} {
  const clientId =
    process.env.GITHUB_CLIENT_ID_MEWT?.trim() ||
    process.env.GITHUB_CLIENT_ID?.trim() ||
    "";
  const clientSecret =
    process.env.GITHUB_CLIENT_SECRET_MEWT?.trim() ||
    process.env.GITHUB_CLIENT_SECRET?.trim() ||
    "";
  return { clientId, clientSecret };
}

function getSigningSecret(): string {
  const { clientSecret } = getGitHubOAuthCredentials();
  return (
    process.env.AUTH_SECRET?.trim() ||
    clientSecret ||
    "mewt-dev-fallback-secret-change-in-prod"
  );
}

export function isGitHubOAuthConfigured(): boolean {
  const { clientId, clientSecret } = getGitHubOAuthCredentials();
  return Boolean(clientId && clientSecret);
}

async function hmacHex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signSessionToken(userId: string): Promise<string> {
  const sig = await hmacHex(userId, getSigningSecret());
  return `${userId}.${sig}`;
}

export async function buildClaimUrl(
  origin: string,
  userId: string,
  returnTo = "/events/ship-it-sunday"
): Promise<string> {
  const signed = await signSessionToken(userId);
  const safeReturnTo = returnTo.startsWith("/") ? returnTo : "/";
  const u = new URL("/api/auth/claim", origin);
  u.searchParams.set("token", signed);
  u.searchParams.set("returnTo", safeReturnTo);
  return u.toString();
}

export async function verifySessionToken(token?: string | null): Promise<string | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const userId = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmacHex(userId, getSigningSecret());
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0 ? userId : null;
}

export function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = decodeURIComponent(part.slice(eq + 1).trim());
      out[k] = v;
    }
  }
  return out;
}

export async function getAuthenticatedUserId(req: Request): Promise<string | null> {
  const cookies = parseCookieHeader(req.headers.get("cookie"));
  return verifySessionToken(cookies[SESSION_COOKIE]);
}

export function buildSessionCookieHeader(signedToken: string, isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(signedToken)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${60 * 60 * 24 * 14}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookieHeader(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}
