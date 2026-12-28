import { getDb } from "@tea-ledger/database";
import { listSmsLog, getSmsStats, updateFarmSettings, getFarmSettings } from "@tea-ledger/sms";
export async function smsRoutes(app) {
    // GET /api/sms-log?farm_id=&limit= - mock/default preview with segments/status
    app.get("/api/sms-log", async (req) => {
        const qs = req.query;
        const farmId = qs.farm_id ?? qs.farmId;
        const limit = qs.limit ? Math.min(Number(qs.limit), 200) : 50;
        const rows = await listSmsLog(farmId, limit);
        return { messages: rows, count: rows.length };
    });
    app.get("/api/sms-stats", async (req) => {
        const qs = req.query;
        const farmId = qs.farm_id ?? qs.farmId;
        const stats = await getSmsStats(farmId);
        return { stats };
    });
    // Farm settings: owner/supervisor phones + sender etc.
    app.get("/api/farms/:farmId/settings", async (req) => {
        const { farmId } = req.params;
        const settings = await getFarmSettings(farmId);
        const db = await getDb();
        // Also fetch owner/supervisor from farm_settings JSON extended fields
        const res = await db.query("SELECT settings FROM farm_settings WHERE farm_id=$1", [farmId]);
        const raw = res.rows[0]?.settings ?? {};
        return { farm_id: farmId, settings, raw };
    });
    app.put("/api/farms/:farmId/settings", async (req, reply) => {
        const { farmId } = req.params;
        const body = req.body;
        // Accept ownerPhone, supervisorPhone, senderId etc. - normalize
        const patch = {};
        if (body.ownerPhone)
            patch.ownerPhone = body.ownerPhone;
        if (body.supervisorPhone)
            patch.supervisorPhone = body.supervisorPhone;
        if (body.owner_phone)
            patch.ownerPhone = body.owner_phone;
        if (body.supervisor_phone)
            patch.supervisorPhone = body.supervisor_phone;
        // Pass through raw settings for rate etc.
        const updated = await updateFarmSettings(farmId, patch);
        return updated;
    });
    // POST /api/farms/:farmId/live-sms-test - fire test SMS to 0740793959 mimicking daily worker+owner messages (uses MOBILESASA if configured, else mock)
    app.post("/api/farms/:farmId/live-sms-test", async (req, reply) => {
        const { farmId } = req.params;
        const body = req.body;
        const toRaw = body.to ?? "0740793959";
        const kgVal = body.kg ?? 56.7;
        const workerName = body.workerName ?? body.worker_name ?? "Kim";
        const kgNum = typeof kgVal === "string" ? Number(kgVal) : kgVal;
        if (!Number.isFinite(kgNum) || kgNum <= 0)
            return reply.status(400).send({ error: "kg must be positive number" });
        const kgUnits = Math.round(kgNum * 10);
        // Rate for farm
        const db = await getDb();
        const rateRes = await db.query("SELECT rate_cents_per_kg FROM rates WHERE farm_id=$1 AND effective_from <= $2 ORDER BY effective_from DESC LIMIT 1", [farmId, new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" })]);
        const rateCents = Number(rateRes.rows[0]?.rate_cents_per_kg ?? 900);
        const { buildDailyWorkerSms, buildCompactDailyOwnerSms, calculateWorkerWeekPayKes, countSegments } = await import("@tea-ledger/core");
        const { createMobileSasaAdapter } = await import("@tea-ledger/sms");
        const dateLabel = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "Africa/Nairobi" }).replace(",", "");
        // Normalize phone to E164
        let toE164 = String(toRaw).trim();
        if (/^0\d{9}$/.test(toE164))
            toE164 = "+254" + toE164.slice(1);
        else if (/^254\d{9}$/.test(toE164))
            toE164 = "+" + toE164;
        else if (!toE164.startsWith("+"))
            toE164 = toE164;
        const amountKes = calculateWorkerWeekPayKes([{ kgUnits, rateCentsPerKg: rateCents }]);
        const workerBody = buildDailyWorkerSms({ workerName, dateLabel, kgUnits, amountKes }).body; // e.g. Dear Kim your tea record ...
        // Also simple English required: Dear kim your todays kg is 567 est net is 786
        const simpleWorkerBody = `Dear ${workerName}, your todays kg is ${kgNum} est net is KES ${amountKes} via ${rateCents / 100}/kg. Wrong? Tell supervisor.`;
        const ownerBody = buildCompactDailyOwnerSms({ dateLabel, totalKgUnits: kgUnits, pickerCount: 1, totalPayEstimateKes: amountKes, lines: [{ name: workerName, kgUnits, amountKes }] }).body;
        // Try MobileSasa if token present, else mock
        let provider = "mock";
        let sentIds = [];
        try {
            const token = process.env.MOBILESASA_TOKEN?.trim();
            if (token) {
                const adapter = createMobileSasaAdapter({ token, senderId: "MOBILESASA" });
                // Send worker simple + owner
                const r1 = await adapter.send({ to: toE164, body: simpleWorkerBody, farmId, type: "daily-worker-live", trackingId: `test-${Date.now()}-w` });
                const r2 = await adapter.send({ to: toE164, body: ownerBody, farmId, type: "daily-owner-live", trackingId: `test-${Date.now()}-o` });
                provider = "mobilesasa";
                sentIds = [r1.providerId ?? "", r2.providerId ?? ""];
                // Log to sms_messages for audit (optional)
                const { randomUUID } = await import("node:crypto");
                for (const [idx, body] of [simpleWorkerBody, ownerBody].entries()) {
                    try {
                        await db.query(`INSERT INTO sms_messages (id, farm_id, type, to_phone, body, segments, status, provider_id, job_key, cost_estimate_cents) VALUES ($1,$2,$3,$4,$5,$6,'queued',$7,$8,$9)`, [randomUUID(), farmId, idx === 0 ? "daily-worker-live-test" : "daily-owner-live-test", toE164, body, countSegments(body), sentIds[idx] ?? null, `test:${farmId}:${Date.now()}:${idx}`, 60]);
                    }
                    catch { }
                }
                return { ok: true, provider, to: toE164, workerBody: simpleWorkerBody, ownerBody, workerGsmBody: workerBody, rate: rateCents / 100, kg: kgNum, amountKes, providerIds: sentIds };
            }
            else {
                return { ok: true, provider: "mock (MOBILESASA_TOKEN not set)", to: toE164, workerBody: simpleWorkerBody, ownerBody, workerGsmBody: workerBody, rate: rateCents / 100, kg: kgNum, amountKes, note: "Set MOBILESASA_TOKEN in Vercel to send real SMS" };
            }
        }
        catch (e) {
            return reply.status(500).send({ error: String(e.message ?? e), to: toE164, attempted: [simpleWorkerBody, ownerBody] });
        }
    });
    // Legacy simple: POST /api/farms/:farmId/owner-phone
    app.post("/api/farms/:farmId/owner-phone", async (req, reply) => {
        const { farmId } = req.params;
        const body = req.body;
        const ownerPhone = body.ownerPhone ?? body.owner_phone;
        const supervisorPhone = body.supervisorPhone ?? body.supervisor_phone;
        if (!ownerPhone && !supervisorPhone)
            return reply.status(400).send({ error: "ownerPhone or supervisorPhone required" });
        const patch = {};
        if (ownerPhone)
            patch.ownerPhone = ownerPhone;
        if (supervisorPhone)
            patch.supervisorPhone = supervisorPhone;
        const updated = await updateFarmSettings(farmId, patch);
        return { ok: true, settings: updated };
    });
}
//# sourceMappingURL=sms.js.map