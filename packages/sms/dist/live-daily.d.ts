import { getDb } from "@tea-ledger/database";
import { lookupMobileSasaDeliveryReport } from "./mobilesasa.js";
/**
 * This is intentionally a narrow, explicit live path. Existing cron/weekly SMS
 * behaviour stays mock-only. A farm must be named in the deployment environment
 * before a completed day can spend a Mobile Sasa unit.
 */
export declare function isLiveDailySmsEnabledForFarm(farmId: string): boolean;
type SendResult = {
    sent: boolean;
    skipped: boolean;
    failed: boolean;
    id?: string;
};
/**
 * Reconciles only already-accepted live daily messages using Mobile Sasa's
 * read-only DLR lookup. It deliberately does not call the sender, create a new
 * idempotency row, resend a message, or spend a unit.
 */
export declare function refreshLiveDailyDeliveryReports(opts: {
    farmId: string;
    limit?: number;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
    lookup?: typeof lookupMobileSasaDeliveryReport;
}): Promise<{
    checked: number;
    updated: number;
    delivered: number;
    sent: number;
    failed: number;
    queued: number;
    unavailable?: boolean;
    message?: string;
}>;
/**
 * Sends individual daily messages to consented workers employed on the completed
 * day, then sends Peter's compact owner summary to the temporary test recipient.
 * It is called only after the complete day has been accepted by the server.
 */
export declare function sendLiveDailySms(opts: {
    farmId: string;
    date: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "live daily SMS disabled";
    readonly workers?: undefined;
    readonly owner?: undefined;
    readonly totalKgUnits?: undefined;
    readonly totalPayEstimateKes?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "daily owner test phone is not configured";
    readonly workers?: undefined;
    readonly owner?: undefined;
    readonly totalKgUnits?: undefined;
    readonly totalPayEstimateKes?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "Mobile Sasa token is not configured";
    readonly workers?: undefined;
    readonly owner?: undefined;
    readonly totalKgUnits?: undefined;
    readonly totalPayEstimateKes?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "no consented workers employed on this day";
    readonly workers?: undefined;
    readonly owner?: undefined;
    readonly totalKgUnits?: undefined;
    readonly totalPayEstimateKes?: undefined;
} | {
    readonly skipped: false;
    readonly workers: SendResult[];
    readonly owner: SendResult;
    readonly totalKgUnits: number;
    readonly totalPayEstimateKes: number;
    readonly reason?: undefined;
}>;
/** Sends a no-plucking notice to the same consented employment roster and owner test recipient. */
export declare function sendLiveNoPluckingSms(opts: {
    farmId: string;
    date: string;
    reason?: string;
}): Promise<{
    readonly skipped: true;
    readonly reason: "live daily SMS disabled";
    readonly workers?: undefined;
    readonly owner?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "daily owner test phone is not configured";
    readonly workers?: undefined;
    readonly owner?: undefined;
} | {
    readonly skipped: true;
    readonly reason: "Mobile Sasa token is not configured";
    readonly workers?: undefined;
    readonly owner?: undefined;
} | {
    readonly skipped: false;
    readonly workers: SendResult[];
    readonly owner: SendResult;
    readonly reason?: undefined;
}>;
export {};
//# sourceMappingURL=live-daily.d.ts.map