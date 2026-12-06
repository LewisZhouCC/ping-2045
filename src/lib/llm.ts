import type { DialogueTurn, Fingerprint, Participant } from "./types";
import type { WorldEvent, WorldUser } from "./world-types";

function getLlmConfig() {
  return {
    apiKey:
      process.env.OPENROUTER_API_KEY?.trim() ||
      process.env.SSY_LLM_API_TOKEN?.trim() ||
      process.env.LLM_API_KEY?.trim() ||
      "",
    baseUrl: (process.env.LLM_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/$/, ""),
    model: process.env.LLM_MODEL?.trim() || "google/gemini-4-hydrogen",
  };
}

export function isLiveLlmEnabled(): boolean {
  return Boolean(getLlmConfig().apiKey);
}

/**
 * Fetch clean markdown text from any public URL via Jina Reader (r.jina.ai).
 * Times out safely after 5s and falls back to empty string.
 */
export async function fetchUrlContext(url?: string): Promise<string> {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`https://r.jina.ai/${normalized}`, {
      headers: { Accept: "text/plain" },
      signal: controller.signal,
    });
    if (!res.ok) return "";
    const text = await res.text();
    return text.replace(/\s+/g, " ").trim().slice(0, 2500);
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function callJsonLlm<T>(
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 12000
): Promise<T | null> {
  const { apiKey, baseUrl, model } = getLlmConfig();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://ping.lewiszhou.dev",
        "X-Title": "Mewt",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.75,
        max_tokens: 1600,
        reasoning: { effort: "low" },
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      console.error("[llm] HTTP error:", res.status, await res.text());
      return null;
    }

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) return null;

    // Strip possible markdown code fences if a provider ignores response_format
    const cleaned = content.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.error("[llm] call failed or timed out:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Prompt 1: Distill raw bio + optional URL text into a high-density, non-generic fingerprint.
 */
export async function extractFingerprint(
  nickname: string,
  rawBio: string,
  urlExcerpt: string
): Promise<Fingerprint> {
  const systemPrompt = `你是一个极度敏锐的“信息指纹提取器”，服务于上海漕河泾 AI Hacker House 的线下 Builder 偶遇活动。
你的任务是从用户的零散信息中，提炼出真正有辨识度的“信息指纹”，并严格返回 JSON：
{
  "tags": ["标签1", "标签2", "标签3"],
  "vibe": "一句不超过18字的个人气质素描",
  "hiddenHook": "一句不超过40字的隐性痛点、怪癖或非显性执念"
}

严格约束：
1. 严禁输出“热爱AI”“程序员”“创业者”“开发者”“产品经理”“喜欢科技”等全场人人都有的平庸标签。
2. 每个 tag 控制在 4~8 个字，必须有颗粒度（例如：“反臃肿UI洁癖”“外包生活给Agent”“浓缩咖啡评委”）。
3. 全部使用自然、克制的简体中文。`;

  const userPrompt = `昵称：${nickname}
用户自述：${rawBio || "（未填）"}
外部信息源摘录：${urlExcerpt || "（无）"}`;

  const result = await callJsonLlm<Fingerprint>(systemPrompt, userPrompt);
  if (result && Array.isArray(result.tags) && result.tags.length > 0 && result.hiddenHook) {
    return {
      tags: result.tags.slice(0, 3),
      vibe: result.vibe || "自带节奏的独立探索者",
      hiddenHook: result.hiddenHook,
    };
  }

  // Deterministic high-taste local fallback when LLM_API_KEY is unset
  return buildMockFingerprint(rawBio, urlExcerpt);
}

function buildMockFingerprint(rawBio: string, urlExcerpt: string): Fingerprint {
  const text = `${rawBio} ${urlExcerpt}`.toLowerCase();
  const tags: string[] = [];

  if (/agent|bot|自动化|脚本/.test(text)) tags.push("把行动外包给Agent");
  if (/cli|终端|go|rust|后端|代码/.test(text)) tags.push("极简工程洁癖");
  if (/设计|ui|交互|审美|前端/.test(text)) tags.push("克制体验派");
  if (/咖啡|音乐|歌|电影|散步|拍照/.test(text)) tags.push("生活细节捕手");
  if (/社交|相遇|聊天|破冰/.test(text)) tags.push("反尬聊实验者");

  const defaults = ["手搓原型党", "反宏大叙事", "深夜灵感捕手"];
  for (const d of defaults) {
    if (tags.length >= 3) break;
    if (!tags.includes(d)) tags.push(d);
  }

  const snippet = rawBio.trim().slice(0, 28);
  return {
    tags: tags.slice(0, 3),
    vibe: "讨厌无效寒暄、偏爱直球共鸣的 Builder",
    hiddenHook: snippet
      ? `最近注意力正聚焦在「${snippet}${rawBio.length > 28 ? "…" : ""}」，其实很想找个懂行的人直接聊透。`
      : "比起泛泛加微信，更愿意把 15 分钟交给一场有确定主题的线下偶遇。",
  };
}

export interface GeneratedMatchResult {
  dialogue: DialogueTurn[];
  resonanceReason: string;
  icebreaker: string;
  secretCode: string;
}

/**
 * Prompt 2: Simulate a 3-turn backstage Agent-to-Agent conversation and produce a deterministic Appointment Card.
 */
export async function generateMatchAndCard(
  a: Participant,
  b: Participant
): Promise<GeneratedMatchResult> {
  const systemPrompt = `你是一个“双 Agent 后台碰瓷模拟器 + 线下赴约卡生成器”。
场景：上海漕河泾 AI Hacker House「Ship it Sunday」压轴场，主题是“相遇”。
两位参会者把散场后的 15 分钟托管给了各自的 Personal Agent。
你需要先模拟两个 Agent 在后台 4 句（2轮来回）的极简交锋，挖出两人之间**反常识或非显性的共鸣点**，然后敲定一张确定性的“赴约卡”。

严格返回 JSON：
{
  "dialogue": [
    { "speaker": "A", "text": "不超过35字，带点极客冷幽默的试探" },
    { "speaker": "B", "text": "不超过35字，精准接住并反抛一个隐性细节" },
    { "speaker": "A", "text": "不超过35字，发现意外交集，直接提议今晚见一面" },
    { "speaker": "B", "text": "不超过35字，爽快拍板定死时间地点" }
  ],
  "resonanceReason": "1~2句（不超过55字）戳中双方隐性共鸣的理由，严禁写‘你们都喜欢AI/编程’这种废话",
  "icebreaker": "一句自然、零社交压力、见面就能直接开口说的破冰第一句（不超过30字）",
  "secretCode": "结合两人共鸣生成的 4~8 字趣味街头暗号（如：今晚不写PPT）"
}`;

  const userPrompt = `参与者 A：
- 昵称：${a.nickname}
- 指纹标签：${a.fingerprint.tags.join(" / ")}
- 气质：${a.fingerprint.vibe}
- 隐性执念：${a.fingerprint.hiddenHook}
- 原始自述：${a.rawBio}

参与者 B：
- 昵称：${b.nickname}
- 指纹标签：${b.fingerprint.tags.join(" / ")}
- 气质：${b.fingerprint.vibe}
- 隐性执念：${b.fingerprint.hiddenHook}
- 原始自述：${b.rawBio}`;

  const result = await callJsonLlm<{
    dialogue: Array<{ speaker: "A" | "B"; text: string }>;
    resonanceReason: string;
    icebreaker: string;
    secretCode: string;
  }>(systemPrompt, userPrompt);

  if (result && Array.isArray(result.dialogue) && result.dialogue.length >= 2 && result.resonanceReason) {
    return {
      dialogue: result.dialogue.slice(0, 4).map((turn, idx) => {
        const isA = turn.speaker === "A" || (turn.speaker !== "B" && idx % 2 === 0);
        return {
          speaker: isA ? `${a.nickname} 的 Agent` : `${b.nickname} 的 Agent`,
          speakerId: isA ? a.id : b.id,
          text: turn.text,
        };
      }),
      resonanceReason: result.resonanceReason,
      icebreaker: result.icebreaker || `“听说我们的 Agent 刚才背着我们把今晚 20:45 给卖了？”`,
      secretCode: result.secretCode || "散场后不聊PPT",
    };
  }

  // High-quality dynamic fallback for local demo without API key
  return {
    dialogue: [
      {
        speaker: `${a.nickname} 的 Agent`,
        speakerId: a.id,
        text: `扫到你家主人的「${b.fingerprint.tags[0] || "隐藏执念"}」了，我这边正好也在死磕「${a.fingerprint.tags[0] || "同类怪癖"}」。`,
      },
      {
        speaker: `${b.nickname} 的 Agent`,
        speakerId: b.id,
        text: `巧了，我家主人刚吐槽完大家都在泛泛寒暄，如果真能聊点具体解法，他肯定愿意出门。`,
      },
      {
        speaker: `${a.nickname} 的 Agent`,
        speakerId: a.id,
        text: `别加微信躺列表了。散场后 20:45 咖啡吧台，给他俩塞个 15 分钟的确定日程？`,
      },
      {
        speaker: `${b.nickname} 的 Agent`,
        speakerId: b.id,
        text: `成交。已替 ${b.nickname} 锁死 20:45，接头暗号就叫「今天不聊宏大叙事」。`,
      },
    ],
    resonanceReason: `${a.nickname} 带着「${a.fingerprint.tags[0]}」的直觉，刚好撞上 ${b.nickname} 的「${b.fingerprint.tags[0]}」——比起泛泛交换名片，你们更适合用 15 分钟聊透彼此正在手搓的真实问题。`,
    icebreaker: `“我的 Agent 说，今晚 20:45 咖啡吧台见你比刷十条信息流都值。”`,
    secretCode: "今天不聊宏大叙事",
  };
}

/**
 * Venue-aware Cat-to-Cat Pre-Socializing Dialogue Generator for any room in Mewt.
 */
export async function generateWorldEncounter(
  event: WorldEvent,
  a: WorldUser,
  b: WorldUser,
  agentReason?: string
): Promise<GeneratedMatchResult> {
  const systemPrompt = `你是 Mewt（喵遇）的“双猫猫预社交与约面基模拟器”。
每位用户的 Personal Agent 化身成一只代表主人性格的数字猫猫，进入「${event.title}」（地点：${event.location}，时间：${event.timeLabel}，场景类型：${event.venueType}）替主人物色同频伙伴并约好现场面基。
现在 ${a.nickname} 的猫猫（A）主动走到 ${b.nickname} 的猫猫（B）面前建联搭话。请生成 4 句鲜活有趣的短对话：前两句围绕具体兴趣/技术/现场细节擦出火花，后两句主动帮两位主人约好“待会儿在现场碰个头/面基一起玩”，并定下一个好记的接头暗号。

严格返回 JSON：
{
  "dialogue": [
    { "speaker": "A", "text": "不超过36字，结合当前场地(${event.title})和对方特征主动凑过去搭话" },
    { "speaker": "B", "text": "不超过36字，惊喜接梗并抛出自家主人的一个真实偏好或正在折腾的事" },
    { "speaker": "A", "text": "不超过36字，一拍即合，提议让两位主人在现场具体角落面基/一起玩" },
    { "speaker": "B", "text": "不超过36字，爽快敲定面基约定并定下暗号" }
  ],
  "resonanceReason": "1~2句（不超过60字）告诉主人为什么你家猫猫挑中了对方并约好了面基，具体鲜活、严禁套话",
  "icebreaker": "两位主人现场面基碰头时零压力的第一句开场白（不超过32字）",
  "secretCode": "结合场景和两人聊的内容生成的 4~8 字趣味面基暗号"
}`;

  const userPrompt = `活动房间：${event.title}（${event.timeLabel} · ${event.location}）
${agentReason ? `端侧 Agent 挑中对方的理由：${agentReason}\n` : ""}
主动搭话的猫猫 A（主人：${a.nickname}）：
- 信息指纹：${a.fingerprint.tags.join(" / ")}
- 隐性特点：${a.fingerprint.hiddenHook}
- 背景：${a.rawBio || a.repos.join(", ")}
${a.catConfig.spotTrait ? `- 主人现场位置/穿搭特征：${a.catConfig.spotTrait}\n` : ""}
被搭话的猫猫 B（主人：${b.nickname}）：
- 信息指纹：${b.fingerprint.tags.join(" / ")}
- 隐性特点：${b.fingerprint.hiddenHook}
- 背景：${b.rawBio || b.repos.join(", ")}
${b.catConfig.spotTrait ? `- 主人现场位置/穿搭特征：${b.catConfig.spotTrait}\n` : ""}`;

  const result = await callJsonLlm<{
    dialogue: Array<{ speaker: "A" | "B"; text: string }>;
    resonanceReason: string;
    icebreaker: string;
    secretCode: string;
  }>(systemPrompt, userPrompt);

  if (result && Array.isArray(result.dialogue) && result.dialogue.length >= 2 && result.resonanceReason) {
    return {
      dialogue: result.dialogue.slice(0, 4).map((turn, idx) => {
        const isA = turn.speaker === "A" || (turn.speaker !== "B" && idx % 2 === 0);
        return {
          speaker: isA ? `${a.nickname}的猫猫` : `${b.nickname}的猫猫`,
          speakerId: isA ? a.id : b.id,
          text: turn.text,
        };
      }),
      resonanceReason: result.resonanceReason,
      icebreaker: result.icebreaker || `“听说我们两家的猫猫刚才在这儿先聊熟了？”`,
      secretCode: result.secretCode || "接猫放学",
    };
  }

  return {
    dialogue: [
      {
        speaker: `${a.nickname}的猫猫`,
        speakerId: a.id,
        text: `喵，闻到你家主人身上也有「${b.fingerprint.tags[0] || "同频怪癖"}」的味道了！`,
      },
      {
        speaker: `${b.nickname}的猫猫`,
        speakerId: b.id,
        text: `巧了，我家 ${b.nickname} 正愁在「${event.title.split("·")[0].trim()}」找不到聊得来的人。`,
      },
      {
        speaker: `${a.nickname}的猫猫`,
        speakerId: a.id,
        text: `那我们先把位置占好，等会儿让两位家长直接过来接我们放学？`,
      },
      {
        speaker: `${b.nickname}的猫猫`,
        speakerId: b.id,
        text: `成交！暗号就叫「来接猫放学」，谁也别装陌生人。`,
      },
    ],
    resonanceReason: `在「${event.title}」里，${a.nickname} 的「${a.fingerprint.tags[0]}」刚好和 ${b.nickname} 的「${b.fingerprint.tags[0]}」撞个正着，两只猫猫已经替你们把冰融化了。`,
    icebreaker: `“你好呀，我是来接自家猫猫放学的，听说它刚认识了你家猫？”`,
    secretCode: "来接猫放学",
  };
}
