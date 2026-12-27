import { getDb } from "@tea-ledger/database";
/**
 * M5 SMS Scheduler — idempotent, Africa/Nairobi cron, mock default
 * All jobs use job_key = farmId:date:type[:extra] UNIQUE in sms_messages
 * Restart never double-sends. Decison 28.
 */
export type FarmSettings = {
    ownerPhone?: string;
    supervisorPhone?: string;
    fridayEstimateTime?: string;
};
export declare function getFarmSettings(farmId: string): Promise<FarmSettings>;
export declare function updateFarmSettings(farmId: string, patch: Partial<FarmSettings>): Promise<{
    ownerPhone?: string;
    supervisorPhone?: string;
    fridayEstimateTime?: string;
}>;
export declare function sendDailyOwnerSms(opts: {
    farmId: string;
    date: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "ownerPhone not set";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "no plucking day";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "no pickers";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    sent: boolean;
    jobKey: string;
    segments: number;
    to: string;
    body: string;
    skipped: false;
    readonly reason?: undefined;
}>;
export declare function sendNoPluckingSms(opts: {
    farmId: string;
    date: string;
    reason?: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "ownerPhone not set";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    sent: boolean;
    jobKey: string;
    segments: number;
    to: string;
    body: string;
    skipped: false;
    readonly reason?: undefined;
}>;
/**
 * Friday estimate — 17:00 EAT (14:00 UTC) every Friday. At-or-after tolerant:
 * if the cron fires late (Vercel Hobby can be delayed), we still send for the
 * same week as long as it is still Friday EAT. Idempotent via job_key.
 * Owner only (no supervisor fallback — see docs/DECISIONS.md J1).
 */
export declare function sendFridayEstimate(opts: {
    farmId: string;
    weekStart: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "ownerPhone not set";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "no kg Mon-Fri";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    sent: boolean;
    jobKey: string;
    segments: number;
    to: string;
    body: string;
    skipped: false;
    readonly reason?: undefined;
}>;
export declare function sendSaturdayReminder(opts: {
    farmId: string;
    weekStart: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "supervisorPhone not set";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "already submitted";
    sent?: undefined;
    jobKey?: undefined;
    segments?: undefined;
    to?: undefined;
    body?: undefined;
} | {
    sent: boolean;
    jobKey: string;
    segments: number;
    to: string;
    body: string;
    skipped: false;
    readonly reason?: undefined;
}>;
export declare function sendWeeklyReceipts(opts: {
    farmId: string;
    weekStart: string;
}): Promise<{
    workerId: string;
    sent: boolean;
    jobKey: string;
}[]>;
export declare function addDays(dateStr: string, days: number): string;
export declare function listSmsLog(farmId?: string, limit?: number): Promise<unknown[]>;
export declare function applyDeliveryReport(providerId: string, status: string, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<number>;
export declare function applyMobileSasaDeliveryReport(opts: {
    trackingId?: string;
    providerId?: string;
    status: string;
}, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<number>;
export declare function getSmsStats(farmId?: string): Promise<unknown[]>;
//# sourceMappingURL=scheduler.d.ts.map