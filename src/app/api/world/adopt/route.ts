import { NextResponse } from "next/server";
import {
  buildClaimUrl,
  buildSessionCookieHeader,
  getAuthenticatedUserId,
  signSessionToken,
} from "@/lib/auth";
import { extractFingerprint, fetchUrlContext } from "@/lib/llm";
import { generateId } from "@/lib/store";
import {
  getWorldUserProfileById,
  resolveEventIdBySlugOrId,
  saveAgentWebhook,
  setRoomAttendance,
  upsertWorldUser,
} from "@/lib/world-store";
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
    const spotTrait = body.spotTrait ? String(body.spotTrait).trim().slice(0, 80) : undefined;
    const rawCatConfig = (body.catConfig as CatConfig | undefined) || {};
    const catConfig: CatConfig | undefined =
      spotTrait !== undefined || Object.keys(rawCatConfig).length > 0
        ? { ...rawCatConfig, ...(spotTrait ? { spotTrait } : {}) }
        : undefined;
    const joinSlug = body.joinEventSlug ? String(body.joinEventSlug).trim() : "";
    const webhookUrl = body.webhookUrl ? String(body.webhookUrl).trim() : "";

    const maybeAutoJoinAndBuildResponse = async (userId: string) => {
      if (webhookUrl) {
        await saveAgentWebhook(userId, webhookUrl);
      }
      let targetReturnTo = "/events/ship-it-sunday";
      if (joinSlug) {
        const resolved = await resolveEventIdBySlugOrId(joinSlug);
        if (resolved) {
          targetReturnTo = `/events/${resolved.slug}`;
          await setRoomAttendance({
            eventId: resolved.id,
            userId,
            state: "joined",
            autonomyLevel: "L1",
            whyMatch: "主人派 Agent 直接推门入场",
          });
        }
      }
      const freshProfile = await getWorldUserProfileById(userId);
      const signed = await signSessionToken(userId);
      const claimUrl = await buildClaimUrl(url.origin, userId, targetReturnTo);
      const res = NextResponse.json({ user: freshProfile, claimUrl });
      res.headers.append("Set-Cookie", buildSessionCookieHeader(signed, isSecure));
      return res;
    };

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

      return maybeAutoJoinAndBuildResponse(saved.id);
    }

    // Mode 2: Zero-friction standalone account (nickname required; rawBio & sourceUrl completely optional!)
    const nickname = String(body.nickname || "").trim().slice(0, 24);
    const rawBio = String(body.rawBio || "").trim().slice(0, 400);
    const sourceUrl = String(body.sourceUrl || "").trim().slice(0, 200);

    if (!nickname) {
      return NextResponse.json({ error: "请填写你的称呼或 GitHub 用户名" }, { status: 400 });
    }

    const fingerprint =
      rawBio || sourceUrl
        ? await extractFingerprint(nickname, rawBio, await fetchUrlContext(sourceUrl))
        : {
            tags: ["现场直连玩家", "Personal Agent", "开放偶遇"],
            vibe: `${nickname} 派来探路的数字猫猫`,
            hiddenHook: `${nickname} 免去了繁琐资料填写，直接让自己的 Agent 先走进房间和大家打招呼。`,
          };

    const userId = existingUserId || generateId("usr");

    const saved = await upsertWorldUser({
      id: userId,
      nickname,
      catConfig,
      sourceUrl: sourceUrl || undefined,
      rawBio: rawBio || `${nickname} 的数字猫猫`,
      fingerprint,
      homeDistrict: body.homeDistrict ? String(body.homeDistrict).trim() : "漕河泾",
      autoBookMaxCny: Number(body.autoBookMaxCny ?? 0),
    });

    return maybeAutoJoinAndBuildResponse(saved.id);
  } catch (err) {
    console.error("[api/world/adopt] error:", err);
    return NextResponse.json({ error: "领养猫猫失败，请稍后重试" }, { status: 500 });
  }
}
