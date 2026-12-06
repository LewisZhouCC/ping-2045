# Mewt · 喵遇

> Ship it Sunday 2026 漕河泾压轴场作品  
> **Mute the noise, let your cat meet first.**  
> 多源线下活动聚合 × Personal Agent 预社交路由器：把陌生大活动折叠成 2~6 人确定性小局。

Online Demo: https://ping.lewiszhou.dev  
Agent Protocol: https://ping.lewiszhou.dev/skill.md

## 核心架构

1. **上游多源活动聚合**：聚合 Luma、趣运动、主办方直连与社区帖等线下活动源，统一为标准化 `Opportunity`（时空坐标、活动透镜 `event_lens`、费用门槛）。
2. **Encounter Hub 连接中枢**：承接用户的粗粒度意图边界（常驻片区、兴趣指纹、L1 授权上限），既做「人 × 活动」宏观筛选，也做单场「人 × 人」微观双 Agent 后台碰瓷。
3. **Personal Agent 本地执行与隐私门禁**：
   - 通过 `/skill.md`（Push Webhook / Pull Inbox）接入；
   - 真实日历、通勤与隐私判断全程留在用户本地 Agent；
   - 分级自主行动：**L1 免打扰直订（Opt-out，自动报名写日历）** / **L2 二选一赴约卡** / **L3 本地静默丢弃（零打扰）**。

## 页面与协议入口

- `/`：Encounter Hub 多活动聚合与极简被动赴约演示舞台
- `/stage`：单场活动 2D 漕河泾 Agent 碰瓷游乐场大屏
- `/event/ship-it-sunday`：单场观众手机端极速入池与赴约卡（含 `.ics` 日历导出）
- `/skill.md`：Personal Agent 原生接入协议（`encounter/v2`）

## 本地开发与终端 Personal Agent 联调

```bash
pnpm install
pnpm dev
```

启动本地 Personal Agent CLI 客户端连接 Encounter Hub（演示真实本地日历门禁 + L1/L2/L3 分流）：

```bash
node scripts/personal-agent.mjs
```

## 部署到 Cloudflare Workers + D1

```bash
pnpm cf:build
pnpm db:migrate:remote
pnpm exec wrangler secret put SSY_LLM_API_TOKEN
pnpm cf:deploy
```
