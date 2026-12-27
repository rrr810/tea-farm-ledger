import type { FastifyReply, FastifyRequest } from "fastify";
import { type DbClient } from "@tea-ledger/database";
export declare const SUPERVISOR_SESSION_MS: number;
export type SupervisorFarmSession = {
    userId: string;
    username: string;
    role: "supervisor";
    farmId: string;
    expiresAt: string | Date;
};
export declare function normalizeSupervisorUsername(value: unknown): {
    ok: true;
    value: string;
} | {
    ok: false;
    reason: string;
};
export declare function validateSupervisorPassword(value: unknown): {
    ok: true;
    value: string;
} | {
    ok: false;
    reason: string;
};
/** Passwords are stored with a versioned scrypt hash, never as plaintext. */
export declare function hashSupervisorPassword(password: string): Promise<string>;
export declare function verifySupervisorPassword(password: string, storedHash: string): Promise<boolean>;
export declare function verifySupervisorPasswordOrDummy(password: string, storedHash?: string): Promise<boolean>;
export declare function createSupervisorSessionToken(): string;
/** Store only a one-way, role-domain-separated session token digest in SQL. */
export declare function digestSupervisorSessionToken(token: string): string;
export declare function requireSupervisorForFarm(req: FastifyRequest, reply: FastifyReply, farmId: string): Promise<SupervisorFarmSession | null>;
export declare function currentSupervisorSession(token: string, dbClient?: DbClient): Promise<SupervisorFarmSession | null>;
export declare function supervisorLoginLock(db: DbClient, farmId: string, username: string): Promise<Date | null>;
export declare function noteSupervisorLoginFailure(db: DbClient, farmId: string, username: string): Promise<Date | null>;
export declare function clearSupervisorLoginFailures(db: DbClient, farmId: string, username: string): Promise<void>;
//# sourceMappingURL=supervisor-auth.d.ts.map