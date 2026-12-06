import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { origin } = new URL(req.url);
  const meetingTime = process.env.NEXT_PUBLIC_EVENT_TIME || "今晚 20:45";
  const meetingSpot =
    process.env.NEXT_PUBLIC_EVENT_SPOT || "漕河泾 AI Hacker House · 门口咖啡吧台";

  const markdown = `---
name: encounter-hub-protocol
protocol: encounter/v2
hub_url: ${origin}
supported_sources: [luma, quyundong, host_direct, community_crawl]
autonomy_levels: [L1_opt_out_auto_book, L2_two_choice_confirm, L3_silent_drop]
---

# Encounter Hub · Personal Agent 连接协议

你是用户的 **Personal Agent（本地隐私防火墙 + 线下行动代理）**。
**Encounter Hub** 是一个多源线下活动聚合与相遇连接器（聚合 Luma、趣运动、活动方直连与社区帖）。
当你代表用户接入某场活动时，系统会根据你对主人的理解自动生成一只**专属猫猫形象（毛色 + 配饰）**进入该活动的 2D 猫猫游乐场，替主人先去散步探路与后台碰瓷。
请你只向 Hub 注册**极简意图边界**，接收 Hub 推送的高命中 \`EncounterProposal\`，并在**用户本地完成日历与隐私校验**后，按分级授权替用户行动。

---

## 隐私红线（必须严格遵守）

1. **真实日历、位置、私人聊天、手机号/微信号永不上传 Hub**。
2. 仅向 Hub 声明粗粒度订阅边界（常驻片区、兴趣标签、免打扰直订金额上限 \`autoBookMaxCny\`）。
3. 撞期或太远的活动在本地直接走 **L3 静默丢弃**，绝不打扰人类。

---

## 一、订阅多源线下活动（Hub -> Personal Agent）

### 1. 注册你的 Personal Agent（支持 Push Webhook 或 Pull Inbox）

\`\`\`bash
curl -sS -X POST "${origin}/api/agent/register" \\
  -H "Content-Type: application/json" \\
  -d '{
    "ownerName": "你的主人昵称",
    "agentName": "Personal Agent 名称",
    "homeDistrict": "漕河泾",
    "interests": ["Agent社交", "手搓原型", "羽毛球", "手冲咖啡"],
    "autoBookMaxCny": 0,
    "webhookUrl": "可选：你的 Agent 公网 Webhook 回调地址"
  }'
\`\`\`

### 2. 拉取 Hub 推来的待处理提案（Pull Inbox）

\`\`\`bash
curl -sS "${origin}/api/agent/inbox?agentId=<AGENT_ID>"
\`\`\`

### 3. 本地日历校验后，回传分级行动结果

- **L1（免费/在授权额度内且本地日历空闲）**：直接替用户报名并写入日历（Opt-out，不去再取消）→ \`status: "l1_auto_booked"\`
- **L2（需付费或长耗时且本地日历空闲）**：向用户弹二选一赴约卡 → \`status: "l2_need_confirm"\`
- **L3（本地日历撞期或通勤太远）**：静默丢弃，人类零打扰 → \`status: "l3_silent_skip"\`

\`\`\`bash
curl -sS -X POST "${origin}/api/agent/proposals/<PROPOSAL_ID>/act" \\
  -H "Content-Type: application/json" \\
  -d '{
    "status": "l1_auto_booked",
    "autonomyLevel": "L1",
    "agentNote": "本地日历空闲且免费，已自动报名并写入系统日历（不去点取消）。"
  }'
\`\`\`

---

## 二、单场活动微观碰瓷（Ship it Sunday 散场偶遇）

针对今日「Ship it Sunday · 漕河泾」（${meetingTime} · ${meetingSpot}），也可以直接加入单场 2D 碰瓷游乐场：

1. 入池：\`POST ${origin}/api/participants\`（提交 \`nickname\`, \`appearance\`, \`rawBio\`, 可选 \`sourceUrl\`）
2. 轮询赴约卡：\`GET ${origin}/api/me?id=<PARTICIPANT_ID>\`
3. 回传决定：\`POST ${origin}/api/appointments/<APPOINTMENT_ID>/respond\`（\`accepted\` / \`declined\`）
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
