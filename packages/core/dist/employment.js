/**
 * Employment periods — Decision 19 inclusive, 17 number reuse
 */
export function isActiveOn(period, dateStr) {
    if (dateStr < period.start_date)
        return false;
    if (period.end_date && dateStr > period.end_date)
        return false;
    return true;
}
export function getActivePeriod(periods, dateStr) {
    const sorted = [...periods].sort((a, b) => a.start_date.localeCompare(b.start_date));
    for (const p of sorted) {
        if (isActiveOn(p, dateStr))
            return p;
    }
    return null;
}
export function isCurrentlyActive(periods) {
    return periods.some(p => p.end_date === null);
}
export function canHire(periods, newStart) {
    // Cannot hire if already active
    if (isCurrentlyActive(periods))
        return { ok: false, reason: "already active — end current period first" };
    // Also check overlapping inclusive dates: newStart must be after last end_date
    const lastEnded = periods.filter(p => p.end_date !== null).sort((a, b) => a.end_date.localeCompare(b.end_date)).pop();
    if (lastEnded && newStart <= lastEnded.end_date) {
        return { ok: false, reason: `start ${newStart} must be after previous end ${lastEnded.end_date} (inclusive)` };
    }
    return { ok: true };
}
export function canFire(periods, endDate) {
    const active = periods.find(p => p.end_date === null);
    if (!active)
        return { ok: false, reason: "no active period to end" };
    if (endDate < active.start_date)
        return { ok: false, reason: "end before start" };
    return { ok: true };
}
/**
 * Phone reuse rule: allowed for different worker only after previous holder is inactive,
 * with verification, full history, Admin notification.
 */
export function canReusePhone(phoneE164, existingWorkers, requestingWorkerId) {
    const holder = existingWorkers.find(w => w.phone_e164 === phoneE164 && w.status === "active" && w.worker_id !== requestingWorkerId);
    if (holder)
        return { ok: false, reason: `number belongs to active worker ${holder.worker_id}` };
    return { ok: true };
}
//# sourceMappingURL=employment.js.map