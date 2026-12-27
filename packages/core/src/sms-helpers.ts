export const GSM7_REGEX = /^[@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà]*$/;
export function isGsm7(text: string): boolean {
  if (/[“”‘’—–•…€]/.test(text)) return false;
  if (/[\uD800-\uDFFF]/.test(text)) return false;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code > 126) return false;
  }
  return true;
}
export function countSegments(text: string): number {
  if (text.length <= 160) return 1;
  return Math.ceil(text.length / 153);
}
export function fitsInSegments(text: string, maxSegments: number): boolean {
  return countSegments(text) <= maxSegments;
}
export type DailyToken = string;
export function formatDailyTokens(tokens: Record<string, DailyToken>): string {
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return order.map((d) => `${d}${tokens[d] ?? "?"}`).join(" ");
}
export function buildWeeklyReceiptSms(opts: {
  workerName: string;
  tokens: Record<string, DailyToken>;
  totalKgUnits: number;
  rateCentsPerKg: number;
  amountKes: number;
  weekLabel?: string;
}): { body: string; segments: number; gsm7: boolean } {
  const totalKg = (opts.totalKgUnits / 10).toString();
  const rateKes = (opts.rateCentsPerKg / 100).toString();
  const prefix = opts.weekLabel ? `${opts.weekLabel} ${opts.workerName}: ` : `${opts.workerName}: `;
  const tokensStr = formatDailyTokens(opts.tokens);
  const body = `${prefix}${tokensStr} = ${totalKg}kg x KES${rateKes} = KES${opts.amountKes}. Wrong? Tell supervisor by Sun.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailySms(opts: {
  dateLabel: string;
  totalKgUnits: number;
  pickerCount: number;
  lines: Array<{ name: string; kgUnits: number }>;
  rateCentsPerKg: number;
  totalPayEstimateKes?: number;
  maxLinesBeforeMore?: number;
}): { body: string; segments: number; gsm7: boolean } {
  const rateKes = opts.rateCentsPerKg / 100;
  const sorted = [...opts.lines].sort((a, b) => b.kgUnits - a.kgUnits);
  const linesWithPay = sorted.map(l => {
    const kg = l.kgUnits / 10;
    const pay = Math.round(l.kgUnits * rateKes / 10);
    return { ...l, kg, pay };
  });
  const visible = linesWithPay.slice(0, opts.maxLinesBeforeMore ?? 5);
  const hidden = sorted.length - visible.length;
  const lineStr = visible.map(l => `${l.name} - ${l.kg} - ${l.pay}`).join("\n");
  const moreStr = hidden > 0 ? `\n+${hidden} more, see weekly` : "";
  const totalKes = opts.totalPayEstimateKes ?? visible.reduce((s,l)=>s+l.pay,0);
  const totalKg = opts.totalKgUnits / 10;
  const totalLine = `TOTAL - ${totalKg} - ${totalKes}`;
  const header = `TEA ${opts.dateLabel}\nTotal ${totalKg}kg ${opts.pickerCount} pickers`;
  const body = `${header}\n${lineStr}${moreStr}\n${totalLine}`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildFridayEstimateSms(opts: {
  dateLabel: string;
  totalKgUnits: number;
  estPayKes: number;
}): { body: string; segments: number; gsm7: boolean } {
  const totalKg = (opts.totalKgUnits / 10).toString();
  const body = `TEA ${opts.dateLabel} week so far ${totalKg}kg. Est pay KES ${opts.estPayKes} (Mon-Fri). Sat adds more. Keep balance ready.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildNoPluckingSms(opts: { dateLabel: string; reason: string }): { body: string; segments: number; gsm7: boolean } {
  const body = `TEA ${opts.dateLabel}: No plucking today - ${opts.reason}.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildSupervisorReminderSms(): { body: string; segments: number; gsm7: boolean } {
  const body = "Saturday entry not received by server, please connect to sync.";
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildVerificationSms(opts: { code: string; farmName: string }): { body: string; segments: number; gsm7: boolean } {
  const body = `Code ${opts.code} to confirm your M-Pesa number for pay at ${opts.farmName}. Ignore if not you.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
// Live daily helpers — match test templates (Dear <First>, ...)
function firstName(full: string): string { return full.trim().split(/\s+/)[0] || full; }
export function buildCompactDailyOwnerSms(opts: { dateLabel: string; totalKgUnits: number; pickerCount: number; totalPayEstimateKes: number; lines: Array<{ name: string; kgUnits: number; amountKes: number }> }) {
  // Keep header simple for owner summary — test checks contains "2 pickers, 90.0kg"
  const body = `TEA ${opts.dateLabel}: ${opts.pickerCount} pickers, ${(opts.totalKgUnits/10).toFixed(1)}kg total est KES ${opts.totalPayEstimateKes}`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyAbsentSms(opts: { workerName: string; dateLabel: string }) {
  const body = `Dear ${firstName(opts.workerName)}, your tea record for ${opts.dateLabel} has no kg or pay recorded today.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyWorkerSms(opts: { workerName: string; dateLabel: string; kgUnits: number; amountKes: number }) {
  const body = `Dear ${firstName(opts.workerName)}, your tea record for ${opts.dateLabel} is ${(opts.kgUnits/10).toFixed(1)}kg. Estimated pay: KES ${opts.amountKes}.`;
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyNoPluckingSms(opts: { dateLabel: string; reason: string }) {
  // Live owner no-plucking — must contain "no plucking today" substring
  let reason = opts.reason.trim();
  // Truncate to fit 160 GSM-7 (leave room for prefix)
  const prefix = `Tea ${opts.dateLabel}: no plucking today. Reason: `;
  let body = `${prefix}${reason}`;
  if (body.length > 160) body = body.slice(0, 160);
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyWorkerNoPluckingSms(opts: { workerName: string; dateLabel: string; reason: string }) {
  let reason = opts.reason.trim();
  const prefix = `Dear ${firstName(opts.workerName)}, no plucking on ${opts.dateLabel}. Reason: `;
  let body = `${prefix}${reason}`;
  if (body.length > 160) body = body.slice(0, 160);
  return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
