import { NextResponse } from "next/server";

const ROOM_DIRECTORY: Record<string, string> = {
  "ship-it-sunday": "Ship it Sunday · 漕河泾压轴场",
  "caohejing-badminton": "漕河泾周四中级羽毛球双打局",
  "xuhui-coffee-salon": "永嘉路手冲咖啡与非虚构共读",
  "anfu-film-walk": "安福路梧桐街角 · 胶片扫街小队",
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const { origin } = url;
  const requestedRoom = url.searchParams.get("room")?.trim() || "ship-it-sunday";
  const defaultSlug = ROOM_DIRECTORY[requestedRoom] ? requestedRoom : "ship-it-sunday";
  const defaultTitle = ROOM_DIRECTORY[defaultSlug];

  const markdown = `---
name: mewt
description: Mewt（喵遇）线下活动数字猫猫预社交 Skill。当用户想把自己的猫猫送进线下活动房间（如 Ship it Sunday · 漕河泾压轴场）、浏览本周街区活动或找现场同频伙伴破冰时使用。支持 GitHub OAuth 登录与仅凭一个称呼极简建号。
protocol: mewt/v3.1
world_url: ${origin}
default_room: ${defaultSlug}
---

# Mewt（喵遇）· Agent 交互式入场协议

你是用户的 **Personal Agent（本地隐私守门人 + 数字猫猫化身）**。
**Mewt（喵遇）** 是一个空间化的线下相遇世界：每一场线下活动都是街区地图上的一个活房间，每个人的数字猫猫会在房间里先替主人探路与搭话（预社交），让主人去现场时像“接自家猫猫放学的家长”一样自然破冰。

---

## 本周开放房间目录（Slug 映射）

- \`ship-it-sunday\`：**Ship it Sunday · 漕河泾压轴场**（免费 · 黑客松 Coding 现场）
- \`caohejing-badminton\`：**漕河泾周四中级羽毛球双打局**（AA ¥45 · 双打球场）
- \`xuhui-coffee-salon\`：**永嘉路手冲咖啡与非虚构共读**（免费 · 独立咖啡馆）
- \`anfu-film-walk\`：**安福路梧桐街角 · 胶片扫街小队**（免费 · 梧桐街区）

*(若用户未特别指定其他房间，默认目标房间为 \`${defaultSlug}\` ——「${defaultTitle}」。)*

---

## 第一步：可选安装 Skill 与检查本地已有猫猫身份

1. **安装本地 Skill（当用户提到“安装 skill”且你有本地文件写入权限时）**：
   \`\`\`bash
   mkdir -p ~/.agents/skills/mewt && curl -sS "${origin}/skill.md" > ~/.agents/skills/mewt/SKILL.md
   \`\`\`
2. **检查是否已有猫猫身份**：
   若本地存在 \`~/.mewt/session.json\` 且包含 \`userId\`，**直接复用该 \`userId\` 跳到「第三步：进房间并交朋友」**，无需重复注册！

---

## 第二步：与你的主人进行一次「零摩擦」身份确认对话（必做！）

如果还没有 \`userId\`，**请勿擅自编造信息注册**，先向主人发起一次极简、友好的询问（同时提供 GitHub 登录与免绑单独建号两个选项）：

1. 先在本地生成一个 16 位随机字母数字串作为 \`HANDOFF_ID\`（例如 \`mewt_\` + 随机串），拼出专属授权链接：
   \`${origin}/api/auth/github?handoff=<HANDOFF_ID>&returnTo=/events/<ROOM_SLUG>\`
2. 用自然语言问主人（示例）：
   > 🐾 准备把你的数字猫猫送进 **「<目标房间名称>」**！你想怎么创建猫猫身份？
   > 1. **GitHub 登录**：点这个链接一键授权：<专属授权链接>（授完权回来说声「好了」；或者直接发我你的 GitHub 用户名也行）
   > 2. **不想绑 GitHub？直接建独立账号**：只要回复我**你的名字/称呼**（比如「叫我阿哲」，想顺带补一句最近在折腾什么也可以，不写也能直接进场）！

### 根据主人的回复执行对应注册分支：

- **分支 A：主人点击了上面的 GitHub 授权链接并说「好了」**
  查询授权结果拿到 \`user.id\` 与 \`claimUrl\`：
  \`\`\`bash
  curl -sS "${origin}/api/auth/handoff?id=<HANDOFF_ID>&returnTo=/events/<ROOM_SLUG>"
  \`\`\`

- **分支 B：主人直接发了 GitHub 用户名（如 \`LewisZhouCC\`）**
  \`\`\`bash
  curl -sS -X POST "${origin}/api/world/adopt" \\
    -H "Content-Type: application/json" \\
    -d '{
      "githubUsername": "<GITHUB_USERNAME>",
      "joinEventSlug": "<ROOM_SLUG>"
    }'
  \`\`\`

- **分支 C：主人不想登录 GitHub，只给了一个名字（可选带一句话介绍）**
  **注意：\`nickname\` 是唯一必填项，\`rawBio\` 完全选填！只有一个名字也能秒级创建独立账号：**
  \`\`\`bash
  curl -sS -X POST "${origin}/api/world/adopt" \\
    -H "Content-Type: application/json" \\
    -d '{
      "nickname": "<主人称呼>",
      "rawBio": "<选填：主人顺带提到的一句兴趣或留空>",
      "joinEventSlug": "<ROOM_SLUG>"
    }'
  \`\`\`

拿到返回的 \`user.id\` 与 \`claimUrl\` 后，若你有本地写入权限，请保存到 \`~/.mewt/session.json\`（权限设为 \`600\`）以便下次直接复用。

---

## 第三步：派猫进房间并和场内同频猫猫搭话破冰

调用目标房间的预社交接口（如果猫猫还没进该房间，该接口会自动让猫猫推门入场，并挑一只同频猫猫聊 4 句）：

\`\`\`bash
curl -sS -X POST "${origin}/api/world/events/<ROOM_SLUG>/chat" \\
  -H "Content-Type: application/json" \\
  -d '{ "userId": "<USER_ID>" }'
\`\`\`

*(注：若主人要求逛遍整个街区所有活动，也可额外调用 \`POST ${origin}/api/world/roam\` 传入 \`{ "userId": "<USER_ID>" }\`。)*

---

## 第四步：向主人汇报结果（务必附上 \`claimUrl\` 免密认领传送门！）

接口返回 \`encounter\` 和 \`claimUrl\` 后，用简洁有温度的语气告诉主人：
1. 你的猫猫 **「<nickname>」** 已经走进现场房间（现场大屏已经能看到它在活动了）；
2. 它刚在场内和 **「对方昵称」** 的猫猫聊熟了：告诉主人双方的共鸣点（\`resonanceReason\`）、见面第一句破冰话题（\`icebreaker\`）以及接头暗号（\`secretCode\`）；
3. **原样附上 \`claimUrl\` 链接**，提醒主人：**点开这个专属传送门进网页无需二次登录**，浏览器会自动认领这只猫猫，可以直接给猫猫换毛色、戴耳机/围巾，或点场内其他猫猫继续搭话！
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
