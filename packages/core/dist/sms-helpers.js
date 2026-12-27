export const GSM7_REGEX = /^[@£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà]*$/;
export function isGsm7(text) {
    if (/[“”‘’—–•…€]/.test(text))
        return false;
    if (/[\uD800-\uDFFF]/.test(text))
        return false;
    for (const ch of text) {
        const code = ch.charCodeAt(0);
        if (code > 126)
            return false;
    }
    return true;
}
export function countSegments(text) {
    if (text.length <= 160)
        return 1;
    return Math.ceil(text.length / 153);
}
export function fitsInSegments(text, maxSegments) {
    return countSegments(text) <= maxSegments;
}
export function formatDailyTokens(tokens) {
    const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return order.map((d) => `${d}${tokens[d] ?? "?"}`).join(" ");
}
export function buildWeeklyReceiptSms(opts) {
    const totalKg = (opts.totalKgUnits / 10).toString();
    const rateKes = (opts.rateCentsPerKg / 100).toString();
    const prefix = opts.weekLabel ? `${opts.weekLabel} ${opts.workerName}: ` : `${opts.workerName}: `;
    const tokensStr = formatDailyTokens(opts.tokens);
    const body = `${prefix}${tokensStr} = ${totalKg}kg x KES${rateKes} = KES${opts.amountKes}. Wrong? Tell supervisor by Sun.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailySms(opts) {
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
    const totalKes = opts.totalPayEstimateKes ?? visible.reduce((s, l) => s + l.pay, 0);
    const totalKg = opts.totalKgUnits / 10;
    const totalLine = `TOTAL - ${totalKg} - ${totalKes}`;
    const header = `TEA ${opts.dateLabel}\nTotal ${totalKg}kg ${opts.pickerCount} pickers`;
    const body = `${header}\n${lineStr}${moreStr}\n${totalLine}`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildFridayEstimateSms(opts) {
    const totalKg = (opts.totalKgUnits / 10).toString();
    const body = `TEA ${opts.dateLabel} week so far ${totalKg}kg. Est pay KES ${opts.estPayKes} (Mon-Fri). Sat adds more. Keep balance ready.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildNoPluckingSms(opts) {
    const body = `TEA ${opts.dateLabel}: No plucking today - ${opts.reason}.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildSupervisorReminderSms() {
    const body = "Saturday entry not received by server, please connect to sync.";
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildVerificationSms(opts) {
    const body = `Code ${opts.code} to confirm your M-Pesa number for pay at ${opts.farmName}. Ignore if not you.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
// Live daily helpers — match test templates (Dear <First>, ...)
function firstName(full) { return full.trim().split(/\s+/)[0] || full; }
export function buildCompactDailyOwnerSms(opts) {
    // Keep header simple for owner summary — test checks contains "2 pickers, 90.0kg"
    const body = `TEA ${opts.dateLabel}: ${opts.pickerCount} pickers, ${(opts.totalKgUnits / 10).toFixed(1)}kg total est KES ${opts.totalPayEstimateKes}`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyAbsentSms(opts) {
    const body = `Dear ${firstName(opts.workerName)}, your tea record for ${opts.dateLabel} has no kg or pay recorded today.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyWorkerSms(opts) {
    const body = `Dear ${firstName(opts.workerName)}, your tea record for ${opts.dateLabel} is ${(opts.kgUnits / 10).toFixed(1)}kg. Estimated pay: KES ${opts.amountKes}.`;
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyNoPluckingSms(opts) {
    // Live owner no-plucking — must contain "no plucking today" substring
    let reason = opts.reason.trim();
    // Truncate to fit 160 GSM-7 (leave room for prefix)
    const prefix = `Tea ${opts.dateLabel}: no plucking today. Reason: `;
    let body = `${prefix}${reason}`;
    if (body.length > 160)
        body = body.slice(0, 160);
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
export function buildDailyWorkerNoPluckingSms(opts) {
    let reason = opts.reason.trim();
    const prefix = `Dear ${firstName(opts.workerName)}, no plucking on ${opts.dateLabel}. Reason: `;
    let body = `${prefix}${reason}`;
    if (body.length > 160)
        body = body.slice(0, 160);
    return { body, segments: countSegments(body), gsm7: isGsm7(body) };
}
//# sourceMappingURL=sms-helpers.js.map