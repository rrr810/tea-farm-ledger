/**
 * Employment periods — Decision 19 inclusive, 17 number reuse
 */
export type EmploymentPeriod = {
    id: string;
    worker_id: string;
    farm_id: string;
    start_date: string;
    end_date: string | null;
    end_reason?: string;
};
export declare function isActiveOn(period: EmploymentPeriod, dateStr: string): boolean;
export declare function getActivePeriod(periods: EmploymentPeriod[], dateStr: string): EmploymentPeriod | null;
export declare function isCurrentlyActive(periods: EmploymentPeriod[]): boolean;
export declare function canHire(periods: EmploymentPeriod[], newStart: string): {
    ok: boolean;
    reason?: string;
};
export declare function canFire(periods: EmploymentPeriod[], endDate: string): {
    ok: boolean;
    reason?: string;
};
/**
 * Phone reuse rule: allowed for different worker only after previous holder is inactive,
 * with verification, full history, Admin notification.
 */
export declare function canReusePhone(phoneE164: string, existingWorkers: Array<{
    worker_id: string;
    phone_e164: string | null;
    status: string;
}>, requestingWorkerId: string): {
    ok: boolean;
    reason?: string;
};
//# sourceMappingURL=employment.d.ts.map