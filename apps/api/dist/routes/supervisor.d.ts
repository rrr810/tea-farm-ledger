import type { FastifyInstance } from "fastify";
/**
 * Supervisor credentials are provisioned by a farm-bound Admin. These routes
 * are intentionally separate from the Admin dashboard login so the field PWA
 * gets a short-lived, least-privilege session only for private ID intake.
 */
export declare function supervisorRoutes(app: FastifyInstance): Promise<void>;
//# sourceMappingURL=supervisor.d.ts.map