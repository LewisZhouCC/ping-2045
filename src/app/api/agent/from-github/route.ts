import { NextResponse } from "next/server";
import { extractFingerprint } from "@/lib/llm";
import { registerAgent } from "@/lib/hub-store";
import { addParticipant } from "@/lib/store";

interface GitHubUser {
  login: string;
  name?: string | null;
  bio?: string | null;
  location?: string | null;
  public_repos?: number;
  followers?: number;
  html_url?: string;
}

interface GitHubRepo {
  name: string;
  description?: string | null;
  language?: string | null;
  stargazers_count?: number;
}

function parseGitHubUsername(raw: string): string {
  const trimmed = raw.trim().replace(/^@/, "");
  const match = trimmed.match(/github\.com\/([A-Za-z0-9-]+)/i);
  if (match) return match[1];
  return trimmed.replace(/[^A-Za-z0-9-]/g, "");
}

async function fetchGitHubProfile(username: string): Promise<{
  user: GitHubUser | null;
  repos: GitHubRepo[];
  rateLimited: boolean;
}> {
  const ghToken = process.env.GITHUB_TOKEN?.trim();
  const headers: Record<string, string> = {
    "User-Agent": "mewt-encounter-hub/1.0",
    Accept: "application/vnd.github+json",
  };
  if (ghToken) {
    headers.Authorization = `Bearer ${ghToken}`;
  }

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
    const body = await req.json();
    const username = parseGitHubUsername(String(body.username || ""));
    if (!username) {
      return NextResponse.json({ error: "请输入有效的 GitHub 用户名" }, { status: 400 });
    }

    const { user, repos, rateLimited } = await fetchGitHubProfile(username);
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
      .map((r) => `${r.name}${r.language ? `(${r.language})` : ""}: ${r.description || "无简介"}`)
      .join(" | ");

    const rawBio = [
      user?.bio ? `GitHub Bio: ${user.bio}` : "",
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

    const homeDistrict =
      user?.location && /上海|shanghai/i.test(user.location) ? "漕河泾" : "漕河泾";

    const agentId = `agt_gh_${username.toLowerCase()}`;
    const agent = await registerAgent({
      id: agentId,
      ownerName: displayName,
      agentName: `${displayName} 的猫猫 (@${username})`,
      homeDistrict,
      interests: [...fingerprint.tags, ...languages, "漕河泾"].slice(0, 8),
      autoBookMaxCny: 0,
    });

    // Also spawn this cat into the live Ship it Sunday playground pool!
    await addParticipant({
      id: `usr_gh_${username.toLowerCase()}`,
      nickname: displayName,
      appearance: `${languages[0] || "代码"} 眼镜 · GitHub @${username}`,
      rawBio: rawBio || `GitHub 开发者 @${username}`,
      sourceUrl: user?.html_url || `https://github.com/${username}`,
      sourceExcerpt: repoSummary.slice(0, 260),
      fingerprint,
      status: "waiting",
      isSeed: false,
      createdAt: Date.now(),
    }).catch(() => {
      // ignore duplicate participant if same GitHub user re-imports
    });

    return NextResponse.json({
      profile: {
        username: user?.login || username,
        displayName,
        bio: user?.bio || "",
        languages,
        repoNames: repos.slice(0, 4).map((r) => r.name),
        publicRepos: user?.public_repos ?? repos.length,
        fingerprint,
      },
      agent,
      participantId: `usr_gh_${username.toLowerCase()}`,
    });
  } catch (err) {
    console.error("[api/agent/from-github] error:", err);
    return NextResponse.json({ error: "读取 GitHub 画像失败，请稍后重试" }, { status: 500 });
  }
}
