export declare function calculateWorkerWeekPayCents(entries: Array<{
    kgUnits: number;
    rateCentsPerKg: number;
}>): number;
export declare function calculateWorkerWeekPayKes(entries: Array<{
    kgUnits: number;
    rateCentsPerKg: number;
}>): number;
export declare function computeWeightedRate(entries: Array<{
    kgUnits: number;
    rateCentsPerKg: number;
}>): {
    totalKgUnits: number;
    totalCentsBeforeRounding: number;
    weightedRateCentsPerKg: number;
    bands: Array<{
        rateCentsPerKg: number;
        kgUnits: number;
    }>;
};
export declare function roundCentsToKesHalfUp(cents: number): number;
//# sourceMappingURL=money.d.ts.map