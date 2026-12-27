import { getDb } from "./db.js";
export declare function listUnresolvedConflicts(farmId: string, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<unknown[]>;
export declare function listCorrectionRequests(farmId: string, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<unknown[]>;
//# sourceMappingURL=queries.d.ts.map