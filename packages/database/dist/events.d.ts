import { getDb } from "./db.js";
import type { LedgerEvent } from "@tea-ledger/core";
export type PushResult = {
    accepted: number;
    duplicates: number;
    flaggedAsCorrection: number;
    conflicts: number;
};
export declare function pushEvents(events: LedgerEvent[], dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<PushResult>;
export type PullResult = {
    events: LedgerEvent[];
    nextCursor: number | null;
};
export declare function pullEvents(sinceCursor: number | null, farmId: string, limit?: number, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<PullResult>;
//# sourceMappingURL=events.d.ts.map