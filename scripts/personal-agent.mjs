#!/usr/bin/env node
/**
 * Local Personal Agent CLI Client for Mewt (喵遇) — mewt/v3 protocol
 *
 * Usage:
 *   node scripts/personal-agent.mjs
 */

const WORLD_URL = (process.env.HUB_URL || "https://ping.lewiszhou.dev").replace(/\/$/, "");
const OWNER_NAME = process.env.AGENT_OWNER || "Lewis";
const GITHUB_USER = process.env.GITHUB_USER || "LewisZhouCC";

const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  amber: "\x1b[33m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

function log(prefix, color, msg) {
  const ts = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  console.log(`${C.dim}[${ts}]${C.reset} ${color}${C.bold}${prefix}${C.reset} ${msg}`);
}

async function main() {
  console.log(`\n${C.amber}${C.bold}=== Mewt (喵遇) · Personal Agent CLI Client ===${C.reset}`);
  log("PROTO", C.cyan, `Reading ${WORLD_URL}/skill.md ...`);
  const skillRes = await fetch(`${WORLD_URL}/skill.md`);
  const skillText = await skillRes.text();
  const protoLine = skillText.split("\n").find((l) => l.startsWith("protocol:")) || "protocol: mewt/v3";
  log("PROTO", C.green, `Connected (${protoLine.trim()})`);

  log("ADOPT", C.cyan, `Spawning cat persona for ${OWNER_NAME} (@${GITHUB_USER})...`);
  const adoptRes = await fetch(`${WORLD_URL}/api/world/adopt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ githubUsername: GITHUB_USER }),
  });
  const adoptData = await adoptRes.json();
  if (!adoptRes.ok) throw new Error(JSON.stringify(adoptData));

  const user = adoptData.user;
  log("CAT", C.green, `Cat online: ${user.nickname} (${user.fingerprint.tags.join(" · ")})`);

  log("ROAM", C.cyan, `Roaming neighborhood rooms with local calendar privacy gate...`);
  const roamRes = await fetch(`${WORLD_URL}/api/world/roam`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: user.id }),
  });
  const roamData = await roamRes.json();
  for (const att of roamData.attendances || []) {
    const color = att.state === "joined" ? C.green : att.state === "proposed_l2" ? C.amber : C.dim;
    log(att.autonomyLevel || "ROOM", color, `${att.eventId} -> ${att.state} (${att.agentNote || att.whyMatch})`);
  }

  log("CHAT", C.cyan, `Entering Ship it Sunday room to pre-socialize...`);
  const chatRes = await fetch(`${WORLD_URL}/api/world/events/ship-it-sunday/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: user.id }),
  });
  const chatData = await chatRes.json();
  if (chatRes.ok && chatData.encounter) {
    const enc = chatData.encounter;
    log("FRIEND", C.green, `Met ${enc.userB.nickname}'s cat! Reason: ${enc.resonanceReason}`);
    log("SECRET", C.amber, `Secret code: 「${enc.secretCode}」 · View room: ${WORLD_URL}/events/ship-it-sunday`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
