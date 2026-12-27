export declare function getWeekStartMonday(dateStr: string): string;
export declare function getWeekEndSaturday(weekStartMonday: string): string;
export declare function toYMD(d: Date): string;
export declare function addDays(dateStr: string, days: number): string;
export declare function isMonday(dateStr: string): boolean;
export declare function weekRangeFromDate(dateStr: string): {
    start: string;
    end: string;
};
export declare function isWeekLocked(weekEnd: string, submissionDate?: string | null): boolean;
//# sourceMappingURL=week.d.ts.map