import { type PluckEntry, type WorkerInfo } from "./payroll.js";
/**
 * Server-authoritative weekly leaf register. All stored weight values remain
 * integer tenths of a kilogram; formatting is deliberately string-based so the
 * printable record never rounds a field value through floating point.
 */
export type WeeklyKgRegisterCellState = "recorded" | "absent" | "no-plucking" | "not-employed" | "blank" | "conflict";
export type WeeklyKgRegisterCell = {
    state: WeeklyKgRegisterCellState;
    kgUnits: number | null;
    /** Human-readable paper/CSV token: 34.3, A, NP, —, or 34.3*. */
    label: string;
};
export type WeeklyKgRegisterDay = {
    date: string;
    shortLabel: string;
    isPluckingDay: boolean;
    totalKgUnits: number;
    totalLabel: string;
};
export type WeeklyKgRegisterRow = {
    workerId: string;
    name: string;
    cells: WeeklyKgRegisterCell[];
    totalKgUnits: number;
    totalLabel: string;
};
export type WeeklyKgRegister = {
    farmId: string;
    weekStart: string;
    weekEnd: string;
    status: "open" | "locked" | "incomplete";
    lockedAt: string | null;
    days: WeeklyKgRegisterDay[];
    rows: WeeklyKgRegisterRow[];
    totals: {
        totalKgUnits: number;
        totalLabel: string;
        workerCount: number;
    };
    /** Multiple entries or a conflict flag are surfaced, never selected silently. */
    hasConflicts: boolean;
};
export declare function formatKgUnits(kgUnits: number): string;
/**
 * Builds one Monday–Saturday ledger from the same normalized payroll inputs.
 * A duplicate/conflicted daily entry remains visible with an asterisk and its
 * recorded sum; the report deliberately does not invent a winning entry.
 */
export declare function computeWeeklyKgRegister(opts: {
    farmId: string;
    weekStart: string;
    weekEnd: string;
    status: "open" | "locked" | "incomplete";
    lockedAt: string | null;
    workers: WorkerInfo[];
    plucksByWorker: Map<string, PluckEntry[]>;
    pluckingDays: Array<{
        date: string;
        isPluckingDay: boolean;
    }>;
}): WeeklyKgRegister;
/** Spreadsheet-friendly row register with A / NP / — legend preserved. */
export declare function weeklyKgRegisterToCsv(register: WeeklyKgRegister): string;
/** Branded, landscape-A4, self-contained HTML for browser Print → Save as PDF. */
export declare function weeklyKgRegisterToPrintableHtml(register: WeeklyKgRegister, farmName: string, generatedAt?: string): string;
//# sourceMappingURL=kg-register.d.ts.map