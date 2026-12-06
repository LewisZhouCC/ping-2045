#!/usr/bin/env node
/**
 * Local Personal Agent Demo Client for Encounter Hub (Ping! 2045)
 *
 * Usage:
 *   node scripts/personal-agent.mjs
 *   HUB_URL=http://localhost:3000 node scripts/personal-agent.mjs
 *
 * Demonstrates:
 * 1. Reading /skill.md protocol
 * 2. Registering coarse-grained intent boundaries (never uploading private calendar!)
 * 3. Polling /api/agent/inbox for EncounterProposals pushed by Hub
 * 4. Running local privacy gate (local calendar conflict + commute + L1 budget)
 * 5. Reporting L1 (Opt-out auto-book) / L2 (Confirm card) / L3 (Silent drop) back to Hub
 */

const HUB_URL = (process.env.HUB_URL || "https://ping.lewiszhou.dev").replace(/\/$/, "");
const OWNER_NAME = process.env.AGENT_OWNER || "Lewis";
const AGENT_ID = process.env.AGENT_ID || "agt_lewis_cli_live";
const HOME_DISTRICT = process.env.HOME_DISTRICT || "漕河泾";
const AUTO_BOOK_MAX_CNY = Number(process.env.AUTO_BOOK_MAX_CNY ?? 0);

// Simulated PRIVATE local calendar (stays strictly on user's machine, NEVER uploaded to Hub)
const PRIVATE_LOCAL_CALENDAR = [
  { dayHint: "周六", reason: "周六下午已有私人日程（家庭聚餐）" },
];

const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  amber: "\x1b[33m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
  bold: "\x1b[1m",
};

function log(prefix, color, msg) {
  const ts = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  console.log(`${C.dim}[${ts}]${C.reset} ${color}${C.bold}${prefix}${C.reset} ${msg}`);
}

function evaluateLocalPrivacyGate(proposal) {
  const { event, matchScore } = proposal;

  // 1. Check private local calendar for conflicts
  for (const busy of PRIVATE_LOCAL_CALENDAR) {
    if (event.timeLabel.includes(busy.dayHint)) {
      return {
        status: "l3_silent_skip",
        autonomyLevel: "L3",
        agentNote: `本地私有日历门禁拦截：${busy.reason} → L3 静默丢弃，人类零打扰。`,
      };
    }
  }

  // 2. Check L1 Opt-out autonomy threshold (free / within pre-approved budget + high match)
  if (event.costCny <= AUTO_BOOK_MAX_CNY && matchScore >= 80) {
    return {
      status: "l1_auto_booked",
      autonomyLevel: "L1",
      agentNote: `本地日历空闲 + 免费(¥${event.costCny}) + 匹配度 ${matchScore}% → L1 免打扰直订：已自动报名并写入日程（Opt-out）。`,
    };
  }

  // 3. Otherwise route to L2 (pre-filled 2-choice card for human)
  return {
    status: "l2_need_confirm",
    autonomyLevel: "L2",
    agentNote: `本地日历空闲，但需 AA ¥${event.costCny}（超出 L1 免打扰额度 ¥${AUTO_BOOK_MAX_CNY}）→ L2 弹出二选一赴约卡请示主人。`,
  };
}

async function main() {
  console.log(`\n${C.amber}${C.bold}=== Personal Agent CLI · Encounter Hub Client ===${C.reset}`);
  log("PROTO", C.cyan, `Fetching protocol from ${HUB_URL}/skill.md ...`);

  const skillRes = await fetch(`${HUB_URL}/skill.md`);
  if (!skillRes.ok) {
    throw new Error(`Failed to fetch /skill.md: HTTP ${skillRes.status}`);
  }
  const skillText = await skillRes.text();
  const protoLine = skillText.split("\n").find((l) => l.startsWith("protocol:")) || "protocol: encounter/v2";
  log("PROTO", C.green, `Connected (${protoLine.trim()})`);

  log("REG", C.cyan, `Registering coarse intent boundaries (District=${HOME_DISTRICT}, L1<=¥${AUTO_BOOK_MAX_CNY})...`);
  const regRes = await fetch(`${HUB_URL}/api/agent/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: AGENT_ID,
      ownerName: OWNER_NAME,
      agentName: `${OWNER_NAME} 的本地 Personal Agent (CLI 实时连接)`,
      homeDistrict: HOME_DISTRICT,
      interests: ["Agent社交", "手搓原型", "羽毛球", "手冲咖啡", "漕河泾"],
      autoBookMaxCny: AUTO_BOOK_MAX_CNY,
    }),
  });
  const regData = await regRes.json();
  if (!regRes.ok) {
    throw new Error(`Register failed: ${JSON.stringify(regData)}`);
  }

  log("READY", C.green, `Agent online! ID=${regData.agent.id}`);
  log("INBOX", C.amber, `Polling ${regData.inboxUrl} every 2s... (去网页点「仅推送到 Agent Inbox」即可看到实时联动)`);

  while (true) {
    try {
      const inboxRes = await fetch(`${HUB_URL}/api/agent/inbox?agentId=${encodeURIComponent(AGENT_ID)}`);
      if (inboxRes.ok) {
        const inbox = await inboxRes.json();
        const proposals = inbox.proposals || [];

        for (const p of proposals) {
          console.log("");
          log("RECV", C.cyan, `收到 Hub 提案 [${p.event.source}] 「${p.event.title}」(匹配分 ${p.matchScore}%)`);
          log("GATE", C.dim, `正在本地核对私有日历与预算规则...`);

          // Small dramatic delay for live stage readability
          await new Promise((r) => setTimeout(r, 700));

          const decision = evaluateLocalPrivacyGate(p);
          const color =
            decision.autonomyLevel === "L1"
              ? C.green
              : decision.autonomyLevel === "L2"
              ? C.amber
              : C.red;

          log(decision.autonomyLevel, color, decision.agentNote);

          await fetch(`${HUB_URL}/api/agent/proposals/${p.id}/act`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(decision),
          });
        }
      }
    } catch (err) {
      log("WARN", C.red, `Polling error: ${err.message}`);
    }

    await new Promise((r) => setTimeout(r, 2000));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
