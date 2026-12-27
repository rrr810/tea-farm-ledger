export declare const MAX_KG_PER_WORKER_DAY_TENTHS = 600;
export type ValidationResult = {
    valid: true;
} | {
    valid: false;
    reason: string;
    code: string;
};
export declare function validateKgTenths(kgUnits: number, max?: number): ValidationResult;
export declare function validateWorkerName(name: string): ValidationResult;
export declare function validatePhoneForWorker(phone: string): ValidationResult;
export declare function validateBusinessDate(dateStr: string): ValidationResult;
//# sourceMappingURL=validation.d.ts.map