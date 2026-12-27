export declare const GSM7_REGEX: RegExp;
export declare function isGsm7(text: string): boolean;
export declare function countSegments(text: string): number;
export declare function fitsInSegments(text: string, maxSegments: number): boolean;
export type DailyToken = string;
export declare function formatDailyTokens(tokens: Record<string, DailyToken>): string;
export declare function buildWeeklyReceiptSms(opts: {
    workerName: string;
    tokens: Record<string, DailyToken>;
    totalKgUnits: number;
    rateCentsPerKg: number;
    amountKes: number;
    weekLabel?: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildDailySms(opts: {
    dateLabel: string;
    totalKgUnits: number;
    pickerCount: number;
    lines: Array<{
        name: string;
        kgUnits: number;
    }>;
    rateCentsPerKg: number;
    totalPayEstimateKes?: number;
    maxLinesBeforeMore?: number;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildFridayEstimateSms(opts: {
    dateLabel: string;
    totalKgUnits: number;
    estPayKes: number;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildNoPluckingSms(opts: {
    dateLabel: string;
    reason: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildSupervisorReminderSms(): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildVerificationSms(opts: {
    code: string;
    farmName: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildCompactDailyOwnerSms(opts: {
    dateLabel: string;
    totalKgUnits: number;
    pickerCount: number;
    totalPayEstimateKes: number;
    lines: Array<{
        name: string;
        kgUnits: number;
        amountKes: number;
    }>;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildDailyAbsentSms(opts: {
    workerName: string;
    dateLabel: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildDailyWorkerSms(opts: {
    workerName: string;
    dateLabel: string;
    kgUnits: number;
    amountKes: number;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildDailyNoPluckingSms(opts: {
    dateLabel: string;
    reason: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
export declare function buildDailyWorkerNoPluckingSms(opts: {
    workerName: string;
    dateLabel: string;
    reason: string;
}): {
    body: string;
    segments: number;
    gsm7: boolean;
};
//# sourceMappingURL=sms-helpers.d.ts.map