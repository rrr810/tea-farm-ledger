import { getDb } from "./db.js";
export type WorkerRow = {
    worker_id: string;
    farm_id: string;
    full_name: string;
    phone_e164: string | null;
    status: string;
    verified: boolean;
    consent_at: string | null;
    consent_author: string | null;
};
export declare function createWorker(opts: {
    farmId: string;
    fullName: string;
    phone: string;
    consentAuthor: string;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<{
    worker_id: `${string}-${string}-${string}-${string}-${string}`;
    phone_e164: string;
}>;
export declare function listWorkers(farmId: string, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<WorkerRow[]>;
export declare function startEmployment(period: {
    workerId: string;
    farmId: string;
    startDate: string;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<{
    id: `${string}-${string}-${string}-${string}-${string}`;
}>;
export declare function endEmployment(opts: {
    workerId: string;
    endDate: string;
    reason?: string;
    dbClient?: Awaited<ReturnType<typeof getDb>>;
}): Promise<{
    id: string;
}>;
export declare function listEmployment(workerId: string, dbClient?: Awaited<ReturnType<typeof getDb>>): Promise<unknown[]>;
//# sourceMappingURL=workers.d.ts.map