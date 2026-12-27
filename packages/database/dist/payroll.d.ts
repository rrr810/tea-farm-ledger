import { getDb } from "./db.js";
import type { RateEntry, PluckEntry, WorkerInfo, Adjustment } from "@tea-ledger/core";
export declare function getPayrollData(opts: {
    farmId: string;
    weekStart: string;
    weekEnd: string;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<{
    workers: WorkerInfo[];
    plucksByWorker: Map<string, PluckEntry[]>;
    pluckingDays: Array<{
        date: string;
        isPluckingDay: boolean;
    }>;
    rates: RateEntry[];
    adjustmentsByWorker: Map<string, Adjustment[]>;
    priorAmountsByWorker: Map<string, number[]>;
    firstWeekByWorker: Map<string, boolean>;
    status: "open" | "locked" | "incomplete";
    lockedAt: string | null;
}>;
export declare function savePayrollLines(opts: {
    farmId: string;
    weekStart: string;
    weekEnd: string;
    lines: Array<{
        workerId: string;
        kgUnits: number;
        amountCents: number;
        rateSnapshot: unknown;
        flags: string[];
    }>;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<void>;
export declare function createAdjustment(opts: {
    farmId: string;
    workerId: string;
    correctionWeekStart: string;
    kgUnits: number;
    rateCentsPerKg: number;
    reason: string;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<{
    id: `${string}-${string}-${string}-${string}-${string}`;
    nextWeekStart: string;
}>;
//# sourceMappingURL=payroll.d.ts.map