import { NextResponse } from "next/server";
import {
  buildSessionCookieHeader,
  getAuthenticatedUserId,
  signSessionToken,
} from "@/lib/auth";
import { extractFingerprint, fetchUrlContext } from "@/lib/llm";
import { generateId } from "@/lib/store";
import { upsertWorldUser } from "@/lib/world-store";
import type { CatConfig } from "@/lib/world-types";

interface GitHubUser {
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

function parseGitHubUsername(raw: string): string {
  const trimmed = raw.trim().replace(/^@/, "");
  const match = trimmed.match(/github\.com\/([A-Za-z0-9-]+)/i);
  if (match) return match[1];
  return trimmed.replace(/[^A-Za-z0-9-]/g, "");
}

async function fetchGitHub(username: string): Promise<{
  user: GitHubUser | null;
  repos: GitHubRepo[];
  rateLimited: boolean;
}> {
  const ghToken = process.env.GITHUB_TOKEN?.trim();
  const headers: Record<string, string> = {
    "User-Agent": "mewt-world/1.0",
    Accept: "application/vnd.github+json",
  };
  if (ghToken) headers.Authorization = `Bearer ${ghToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const [uRes, rRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        signal: controller.signal,
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6`,
        { headers, signal: controller.signal }
      ),
    ]);

    if (uRes.status === 403 || uRes.status === 429) {
      return { user: null, repos: [], rateLimited: true };
    }
    if (!uRes.ok) {
      return { user: null, repos: [], rateLimited: false };
    }
    const user = (await uRes.json()) as GitHubUser;
    const repos = rRes.ok ? ((await rRes.json()) as GitHubRepo[]) : [];
    return { user, repos: Array.isArray(repos) ? repos : [], rateLimited: false };
  } catch {
    return { user: null, repos: [], rateLimited: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const isSecure = url.protocol === "https:";
    const cookieUserId = await getAuthenticatedUserId(req);
    const body = await req.json();
    const existingUserId =
      cookieUserId || (body.userId ? String(body.userId).trim() : undefined);
    const catConfig = body.catConfig as CatConfig | undefined;

    // Mode 1: Adopt or re-bind via GitHub public profile
    if (body.githubUsername) {
      const username = parseGitHubUsername(String(body.githubUsername));
      if (!username) {
        return NextResponse.json({ error: "请输入有效的 GitHub 用户名" }, { status: 400 });
      }

      const { user, repos, rateLimited } = await fetchGitHub(username);
      if (!user && !rateLimited) {
        return NextResponse.json(
          { error: `未找到 GitHub 用户「${username}」，请检查拼写` },
          { status: 404 }
        );
      }

      const displayName = user?.name?.trim() || user?.login || username;
      const languages = Array.from(
        new Set(repos.map((r) => r.language).filter((x): x is string => Boolean(x)))
      ).slice(0, 4);
      const repoSummary = repos
        .map((r) => `${r.name}${r.language ? `(${r.language})` : ""}: ${r.description || ""}`)
        .join(" | ");
      const rawBio = [
        user?.bio ? user.bio : "",
        languages.length > 0 ? `常用语言: ${languages.join(", ")}` : "",
        user?.location ? `所在地: ${user.location}` : "",
      ]
        .filter(Boolean)
        .join("；");

      const fingerprint = await extractFingerprint(
        displayName,
        rawBio || `GitHub 开发者 @${username}`,
        repoSummary
      );

      const userId = existingUserId || `usr_gh_${username.toLowerCase()}`;
      const saved = await upsertWorldUser({
        id: userId,
        nickname: displayName,
        catConfig,
        githubUsername: user?.login || username,
        sourceUrl: user?.html_url || `https://github.com/${username}`,
        repos: repos.slice(0, 5).map((r) => r.name),
        rawBio: rawBio || `GitHub @${username}`,
        fingerprint,
      });

      const signed = await signSessionToken(saved.id);
      const res = NextResponse.json({ user: saved });
      res.headers.append("Set-Cookie", buildSessionCookieHeader(signed, isSecure));
      return res;
    }

    // Mode 2: Adopt via nickname + 1-sentence bio / optional blog URL (or /skill.md agent)
    const nickname = String(body.nickname || "").trim().slice(0, 24);
    const rawBio = String(body.rawBio || "").trim().slice(0, 400);
    const sourceUrl = String(body.sourceUrl || "").trim().slice(0, 200);

    if (!nickname) {
      return NextResponse.json({ error: "请填写你的称呼或 GitHub 用户名" }, { status: 400 });
    }
    if (!rawBio && !sourceUrl) {
      return NextResponse.json({ error: "请写一句你的兴趣或粘贴公开链接" }, { status: 400 });
    }

    const urlExcerpt = await fetchUrlContext(sourceUrl);
    const fingerprint = await extractFingerprint(nickname, rawBio, urlExcerpt);
    const userId = existingUserId || generateId("usr");

    const saved = await upsertWorldUser({
      id: userId,
      nickname,
      catConfig,
      sourceUrl: sourceUrl || undefined,
      rawBio,
      fingerprint,
      homeDistrict: body.homeDistrict ? String(body.homeDistrict).trim() : "漕河泾",
      autoBookMaxCny: Number(body.autoBookMaxCny ?? 0),
    });

    const signed = await signSessionToken(saved.id);
    const res = NextResponse.json({ user: saved });
    res.headers.append("Set-Cookie", buildSessionCookieHeader(signed, isSecure));
    return res;
  } catch (err) {
    console.error("[api/world/adopt] error:", err);
    return NextResponse.json({ error: "领养猫猫失败，请稍后重试" }, { status: 500 });
  }
}
