import type { FastifyReply, FastifyRequest } from "fastify";
export type AdminFarmSession = {
    userId: string;
    username: string;
    role: "admin";
    farmId: string;
};
/**
 * Sensitive worker identity endpoints are deliberately separate from the
 * supervisor/public worker list. They require a non-expired owner/admin
 * session bound to the requested farm and always fail closed.
 */
export declare function requireAdminForFarm(req: FastifyRequest, reply: FastifyReply, farmId: string): Promise<AdminFarmSession | null>;
export declare function requireAdminAnyFarm(req: FastifyRequest, reply: FastifyReply): Promise<AdminFarmSession | null>;
//# sourceMappingURL=admin-auth.d.ts.map