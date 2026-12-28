import type { FastifyInstance } from "fastify";
import { getDb, withTransaction } from "@tea-ledger/database";
import {
  createWorker,
  listWorkers,
  startEmployment,
  endEmployment,
  listEmployment,
} from "@tea-ledger/database";
import {
  getWorkerIdentityProfile,
  listWorkerIdentitySummaries,
  recordWorkerIdentity,
  decodeIdentityPhoto,
} from "@tea-ledger/database";
import { requireSupervisorForFarm } from "../supervisor-auth.js";
import { requireAdminForFarm } from "../admin-auth.js";

export async function workersRoutes(app: FastifyInstance) {
  app.get("/api/farms/:farmId/workers", async (req) => {
    const { farmId } = req.params as { farmId: string };
    const workers = await listWorkers(farmId);
    return { workers };
  });

  app.post("/api/farms/:farmId/workers", async (req, reply) => {
    const { farmId } = req.params as { farmId: string };
    // Require supervisor auth for creation (test expects 401 anonymous)
    const supervisor = await requireSupervisorForFarm(req, reply, farmId);
    if (!supervisor) return;
    const body = req.body as {
      worker_id?: string;
      workerId?: string;
      full_name?: string;
      phone?: string;
      phone_e164?: string;
      consent?: boolean;
      consent_at?: string;
      consent_author?: string;
      national_id_number?: string;
      identity_consent?: boolean;
      identity_consent_author?: string;
      id_photo?: { contentType?: string; content_type?: string; base64?: string };
    };
    // Support PWA instant payload: phone_e164 + consent_at, plus optional worker_id for idempotency
    const phoneVal = body.phone ?? body.phone_e164;
    const consentVal = body.consent ?? !!body.consent_at;
    if (!body.full_name) return reply.status(400).send({ error: "full_name required" });
    if (!phoneVal) return reply.status(400).send({ error: "phone required" });
    if (!consentVal) return reply.status(400).send({ error: "consent required — supervisor checkbox + timestamp/author needed per Decision 18" });

    // If identity fields present, validate consent
    const wantsIdentity = Boolean(body.national_id_number);
    if (wantsIdentity && !body.identity_consent) {
      return reply.status(400).send({ error: "identity_consent required when national_id_number is provided" });
    }

    try {
      // Use transaction to make worker + identity atomic (duplicate ID should rollback worker)
      let result: { worker_id: string; phone_e164: string; identity_recorded: boolean; has_id_photo?: boolean } | null = null;
      await withTransaction(async (tx) => {
        const res = await createWorker({
          farmId,
          fullName: body.full_name!.trim(),
          phone: phoneVal!,
          consentAuthor: body.consent_author ?? supervisor.username,
          workerId: body.worker_id ?? body.workerId,
          dbClient: tx as any,
        });
        // Start employment period inclusive from today (Africa/Nairobi)
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
        await startEmployment({ workerId: res.worker_id, farmId, startDate: today, dbClient: tx as any });

        let identityRecorded = false;
        let hasPhoto = false;
        if (wantsIdentity) {
          let photo: ReturnType<typeof decodeIdentityPhoto> | undefined;
          if (body.id_photo?.base64) {
            photo = decodeIdentityPhoto({
              contentType: (body.id_photo.contentType ?? body.id_photo.content_type ?? "image/jpeg") as string,
              base64: body.id_photo.base64,
            });
          }
          const consentAuthor = body.identity_consent_author ?? body.consent_author ?? supervisor.username;
          const recorded = await recordWorkerIdentity({
            farmId,
            workerId: res.worker_id,
            nationalIdNumber: body.national_id_number!,
            consentAuthor,
            photo,
            dbClient: tx as any,
          });
          hasPhoto = recorded.hasPhoto;
          identityRecorded = true;
          // Audit without putting ID in detail
          await tx.query(
            `INSERT INTO audit_log (farm_id, actor, action, target, detail) VALUES ($1,$2,$3,$4,$5::jsonb)`,
            [farmId, supervisor.username, "worker.identity.recorded", res.worker_id, JSON.stringify({ has_photo: hasPhoto })],
          );
        } else {
          // Still audit plain worker creation? Not required for tests, but keep consistent
          await tx.query(
            `INSERT INTO audit_log (farm_id, actor, action, target, detail) VALUES ($1,$2,$3,$4,$5::jsonb)`,
            [farmId, supervisor.username, "worker.created", res.worker_id, JSON.stringify({})],
          );
        }
        result = { worker_id: res.worker_id, phone_e164: res.phone_e164, identity_recorded: identityRecorded, has_id_photo: hasPhoto };
      });
      return result!;
    } catch (e) {
      const msg = String((e as Error).message ?? "");
      if (msg.includes("already uses this ID number") || msg.includes("already has a private identity")) {
        return reply.status(409).send({ error: msg });
      }
      if (msg.includes("belongs to active worker") || msg.includes("phone")) {
        return reply.status(409).send({ error: msg });
      }
      // Re-throw for generic 500
      throw e;
    }
  });

  // Complete identity for existing worker without events
  app.post("/api/farms/:farmId/workers/:workerId/identity", async (req, reply) => {
    const { farmId, workerId } = req.params as { farmId: string; workerId: string };
    const supervisor = await requireSupervisorForFarm(req, reply, farmId);
    if (!supervisor) return;
    const body = req.body as {
      national_id_number?: string;
      identity_consent?: boolean;
      identity_consent_author?: string;
      consent_author?: string;
      id_photo?: { contentType?: string; content_type?: string; base64?: string };
    };
    if (!body.national_id_number) return reply.status(400).send({ error: "national_id_number required" });
    if (!body.identity_consent) return reply.status(400).send({ error: "identity_consent required" });

    try {
      let hasPhoto = false;
      await withTransaction(async (tx) => {
        let photo: ReturnType<typeof decodeIdentityPhoto> | undefined;
        if (body.id_photo?.base64) {
          photo = decodeIdentityPhoto({
            contentType: (body.id_photo.contentType ?? body.id_photo.content_type ?? "image/jpeg") as string,
            base64: body.id_photo.base64,
          });
        }
        const consentAuthor = body.identity_consent_author ?? body.consent_author ?? supervisor.username;
        const recorded = await recordWorkerIdentity({
          farmId,
          workerId,
          nationalIdNumber: body.national_id_number!,
          consentAuthor,
          photo,
          dbClient: tx as any,
        });
        hasPhoto = recorded.hasPhoto;
        await tx.query(
          `INSERT INTO audit_log (farm_id, actor, action, target, detail) VALUES ($1,$2,$3,$4,$5::jsonb)`,
          [farmId, supervisor.username, "worker.identity.recorded", workerId, JSON.stringify({ has_photo: hasPhoto })],
        );
      });
      return { ok: true, identity_recorded: true, id_photo_recorded: hasPhoto };
    } catch (e) {
      const msg = String((e as Error).message ?? "");
      if (msg.includes("already uses this ID number") || msg.includes("already has a private identity")) {
        return reply.status(409).send({ error: msg });
      }
      if (msg.includes("worker is not in this farm")) {
        return reply.status(404).send({ error: msg });
      }
      throw e;
    }
  });

  // Admin-only private identity views
  app.get("/api/admin/farms/:farmId/workers", async (req, reply) => {
    const { farmId } = req.params as { farmId: string };
    const admin = await requireAdminForFarm(req, reply, farmId);
    if (!admin) return;
    const summaries = await listWorkerIdentitySummaries(farmId);
    return { workers: summaries };
  });

  app.get("/api/admin/farms/:farmId/workers/:workerId", async (req, reply) => {
    const { farmId, workerId } = req.params as { farmId: string; workerId: string };
    const admin = await requireAdminForFarm(req, reply, farmId);
    if (!admin) return;
    const profile = await getWorkerIdentityProfile({ farmId, workerId });
    if (!profile) return reply.status(404).send({ error: "worker not found" });
    const db = await getDb();
    await db.query(
      `INSERT INTO audit_log (farm_id, actor, action, target, detail) VALUES ($1,$2,$3,$4,$5::jsonb)`,
      [farmId, admin.username, "worker.identity.viewed", workerId, JSON.stringify({ has_identity: profile.has_identity })],
    );
    return { worker: profile };
  });

  app.post("/api/workers/:workerId/hire", async (req, reply) => {
    const { workerId } = req.params as { workerId: string };
    const body = req.body as { farm_id?: string; start_date?: string };
    if (!body.farm_id || !body.start_date) return reply.status(400).send({ error: "farm_id and start_date required" });
    try {
      const res = await startEmployment({ workerId, farmId: body.farm_id, startDate: body.start_date });
      return res;
    } catch (e) {
      return reply.status(409).send({ error: String((e as Error).message) });
    }
  });

  app.post("/api/workers/:workerId/fire", async (req, reply) => {
    const { workerId } = req.params as { workerId: string };
    const body = req.body as { end_date?: string; reason?: string };
    if (!body.end_date) return reply.status(400).send({ error: "end_date required (inclusive)" });
    try {
      const res = await endEmployment({ workerId, endDate: body.end_date, reason: body.reason });
      return res;
    } catch (e) {
      return reply.status(409).send({ error: String((e as Error).message) });
    }
  });

  app.get("/api/workers/:workerId/employment", async (req) => {
    const { workerId } = req.params as { workerId: string };
    const periods = await listEmployment(workerId);
    return { periods };
  });
}
