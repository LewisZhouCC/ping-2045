/**
 * Generate a standard .ics calendar invite file purely on the client side,
 * turning a passive Agent match into a real calendar event on the user's phone.
 */
export function downloadAppointmentIcs(params: {
  peerNickname: string;
  meetingSpot: string;
  resonanceReason: string;
  icebreaker: string;
  secretCode: string;
  peerAppearance: string;
}) {
  const startIso = process.env.NEXT_PUBLIC_EVENT_DATE_ISO || "20261206T204500";
  // 15-minute deterministic encounter: 20:45 -> 21:00
  const endIso = startIso.replace("204500", "210000");

  const escapeIcs = (str: string) =>
    str.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  const summary = `Ping! 20:45 · 与 ${params.peerNickname} 的 15 分钟偶遇`;
  const description = [
    `【Agent 帮你们约好的线下见面】`,
    `对方特征：${params.peerAppearance}`,
    `接头暗号：${params.secretCode}`,
    `为什么见：${params.resonanceReason}`,
    `破冰第一句：${params.icebreaker}`,
  ].join("\n");

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ping 2045//Ship it Sunday//CN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `DTSTART;TZID=Asia/Shanghai:${startIso}`,
    `DTEND;TZID=Asia/Shanghai:${endIso}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `LOCATION:${escapeIcs(params.meetingSpot)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ping-2045-${params.peerNickname}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadHubEventIcs(params: {
  title: string;
  startIso: string;
  location: string;
  whyMatch: string;
  source: string;
}) {
  const escapeIcs = (str: string) =>
    str.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

  const startIso = params.startIso || "20261206T204500";
  const endIso = startIso.replace(/T(\d{2})(\d{2})00$/, (_, hh, mm) => {
    const nextHour = String((Number(hh) + 1) % 24).padStart(2, "0");
    return `T${nextHour}${mm}00`;
  });

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Encounter Hub//Ping 2045//CN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `DTSTART;TZID=Asia/Shanghai:${startIso}`,
    `DTEND;TZID=Asia/Shanghai:${endIso}`,
    `SUMMARY:${escapeIcs(`[Agent安排] ${params.title}`)}`,
    `LOCATION:${escapeIcs(params.location)}`,
    `DESCRIPTION:${escapeIcs(`来源：${params.source}\n推荐理由：${params.whyMatch}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `encounter-${Date.now().toString(36)}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
