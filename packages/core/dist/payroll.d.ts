export type RateEntry = {
    effectiveFrom: string;
    rateCentsPerKg: number;
};
export declare function rateForDate(dateStr: string, rates: RateEntry[], defaultCents?: number): number;
export type PluckEntry = {
    workerId: string;
    businessDate: string;
    kgUnits: number | null;
    present: boolean;
    conflictFlag?: boolean;
};
export type WorkerInfo = {
    workerId: string;
    fullName: string;
    phoneE164: string | null;
    verified: boolean;
    employmentPeriods: Array<{
        startDate: string;
        endDate: string | null;
    }>;
};
export type Adjustment = {
    workerId: string;
    kgUnits: number;
    rateCentsPerKg: number;
    reason: string;
};
export type PayrollLineInput = {
    worker: WorkerInfo;
    entries: PluckEntry[];
    pluckingDays: Array<{
        date: string;
        isPluckingDay: boolean;
    }>;
    rates: RateEntry[];
    adjustmentsForThisWeek: Adjustment[];
    priorWeekAmounts: number[];
    isFirstWeek: boolean;
};
export type PayrollLine = {
    workerId: string;
    name: string;
    maskedPhone: string;
    phoneE164: string | null;
    verified: boolean;
    daysWorked: number;
    attendanceDenominator: number;
    attendanceRate: number | null;
    totalKgUnits: number;
    totalKg: number;
    rateCentsPerKg: number;
    rateBands: Array<{
        rateCentsPerKg: number;
        kgUnits: number;
    }>;
    amountCents: number;
    amountKes: number;
    isNewWorkerFirstWeek: boolean;
    flags: string[];
    adjustments: Adjustment[];
    adjustmentAmountCents: number;
    adjustmentAmountKes: number;
};
export type PayrollSheet = {
    farmId: string;
    weekStart: string;
    weekEnd: string;
    status: "open" | "locked" | "incomplete";
    lockedAt: string | null;
    lines: PayrollLine[];
    totals: {
        totalKgUnits: number;
        totalKg: number;
        totalAmountCents: number;
        totalAmountKes: number;
        pickerCount: number;
        adjustmentsTotalCents: number;
    };
    flags: {
        toleranceExceeded: boolean;
    };
};
export declare function isActiveOnPayroll(dateStr: string, periods: WorkerInfo["employmentPeriods"]): boolean;
export declare function computePayrollLine(input: PayrollLineInput): PayrollLine;
export declare function computePayrollSheet(opts: {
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
    rates: RateEntry[];
    adjustmentsByWorker: Map<string, Adjustment[]>;
    priorAmountsByWorker: Map<string, number[]>;
    firstWeekByWorker: Map<string, boolean>;
}): PayrollSheet;
export declare function payrollToCsv(sheet: PayrollSheet): string;
export declare function payrollToPrintableHtml(sheet: PayrollSheet, farmName: string): string;
//# sourceMappingURL=payroll.d.ts.map