import { getDb } from "@tea-ledger/database";
const DEMO_FARM = "00000000-0000-4000-a000-000000000099";
export async function cleanupRoutes(app) {
    // POST /api/farms/:farmId/cleanup-demo — removes demo farm only (real farms untouched)
    app.post("/api/farms/:farmId/cleanup-demo", async (req, reply) => {
        const { farmId } = req.params;
        if (farmId !== DEMO_FARM)
            return reply.status(400).send({ error: "only demo farm 0000...0099 can be cleaned via this endpoint" });
        const db = await getDb();
        // Delete in FK order
        const tables = [
            ["sms_messages", "farm_id"], ["sms_jobs", "farm_id"], ["audit_log", "farm_id"],
            ["payroll_lines", "farm_id"], ["payments", "farm_id"], ["adjustments", "farm_id"],
            ["events", "farm_id"], ["pay_weeks", "farm_id"], ["plucking_days", "farm_id"],
            ["rates", "farm_id"], ["employment_periods", "farm_id"], ["workers", "farm_id"],
            ["plucking_days", "farm_id"], ["farm_settings", "farm_id"], ["sessions", "farm_id"],
            ["users", "farm_id"]
        ];
        let deleted = {};
        for (const [t, col] of tables) {
            try {
                const r = await db.query(`DELETE FROM ${t} WHERE ${col}=$1`, [farmId]);
                deleted[t] = (r.rowCount ?? 0);
            }
            catch { }
        }
        try {
            const r = await db.query("DELETE FROM farms WHERE farm_id=$1", [farmId]);
            deleted["farms"] = (r.rowCount ?? 0);
        }
        catch { }
        return { ok: true, demo_farm: farmId, deleted };
    });
    // POST /api/admin/cleanup-duplicates — remove old Tea Farm spam, keep one
    app.post("/api/admin/cleanup-duplicates", async (req, reply) => {
        const body = req.body ?? {};
        const keepFarmId = body.keepFarmId ?? "1088f652-95f1-4c62-abc0-111111111111";
        // We keep any farm whose farm_id starts with keep prefix or exact match, delete others named Tea Farm/Default? safer to list
        const db = await getDb();
        const farms = await db.query("SELECT farm_id, name FROM farms").then(r => r.rows).catch(() => []);
        const toDelete = farms.filter((f) => f.name === "Tea Farm" && !String(f.farm_id).startsWith(keepFarmId.slice(0, 8)) && f.farm_id !== "0e38cdfa-0000-4000-a000-000000000001");
        // Actually keep 1088f652 exact and a49ed642, delete others
        const keepIds = new Set(["1088f652-95f1-4c62-9a1a-000000000001", "1088f652-95f1-4c62-0000-000000000001", "1088f652-95f1-4c62", "1088f652", body.keepFarmId].filter(Boolean));
        // Simpler: delete all Tea Farm except the requested keepFarmId (full prefix match)
        const targets = farms.filter((f) => String(f.farm_id).startsWith("46cdb60b") || String(f.farm_id).startsWith("4d8ba8ef") || String(f.farm_id).startsWith("053aa261") || String(f.farm_id).startsWith("31722829"));
        let deletedFarms = [];
        for (const t of targets) {
            if (String(t.farm_id) === keepFarmId)
                continue;
            // skip if is keep prefix
            if (String(keepFarmId).startsWith(String(t.farm_id).slice(0, 8)) && keepFarmId.includes(String(t.farm_id).slice(0, 8)))
                continue;
            try {
                // delete children first
                for (const tbl of ["workers", "employment_periods", "events", "pay_weeks", "rates", "plucking_days", "farm_settings", "users", "sessions", "sms_messages", "audit_log", "payroll_lines"]) {
                    try {
                        await db.query(`DELETE FROM ${tbl} WHERE farm_id=$1`, [t.farm_id]);
                    }
                    catch { }
                }
                await db.query("DELETE FROM farms WHERE farm_id=$1", [t.farm_id]);
                deletedFarms.push(t);
            }
            catch (e) { }
        }
        return { ok: true, keep: keepFarmId, deleted: deletedFarms };
    });
    // POST /api/admin/nuke-keep-only — keep one farm, delete all others + their data (admin only)
    app.post("/api/admin/nuke-keep-only", async (req, reply) => {
        const body = req.body ?? {};
        const keepFarmId = body.keepFarmId;
        if (!keepFarmId)
            return reply.status(400).send({ error: "keepFarmId required" });
        const wipeWorkers = body.wipeWorkers === true;
        const db = await getDb();
        const allFarms = await db.query("SELECT farm_id, name FROM farms").then(r => r.rows).catch(() => []);
        const keep = allFarms.find((f) => f.farm_id === keepFarmId);
        if (!keep)
            return reply.status(404).send({ error: "keepFarmId not found", farms: allFarms });
        const toDelete = allFarms.filter((f) => f.farm_id !== keepFarmId);
        let deletedFarms = [];
        for (const t of toDelete) {
            try {
                for (const tbl of ["sms_messages", "sms_jobs", "audit_log", "payroll_lines", "payments", "adjustments", "events", "pay_weeks", "plucking_days", "rates", "employment_periods", "workers", "farm_settings", "users", "sessions", "supervisor_login_throttles"]) {
                    try {
                        await db.query(`DELETE FROM ${tbl} WHERE farm_id=$1`, [t.farm_id]);
                    }
                    catch { }
                }
                await db.query("DELETE FROM farms WHERE farm_id=$1", [t.farm_id]);
                deletedFarms.push(t);
            }
            catch { }
        }
        let wipedWorkers = 0;
        if (wipeWorkers) {
            for (const tbl of ["events", "pay_weeks", "payroll_lines", "employment_periods", "workers", "plucking_days"]) {
                try {
                    const r = await db.query(`DELETE FROM ${tbl} WHERE farm_id=$1`, [keepFarmId]);
                    wipedWorkers += (r.rowCount ?? 0);
                }
                catch { }
            }
        }
        const h = await db.query("SELECT 1 as one").then(() => ({ db: "connected", type: db.type })).catch(e => ({ db: "error", error: String(e) }));
        return { ok: true, kept: keep, deleted: deletedFarms, wipedWorkers, health: h };
    });
    // GET /api/debug/e2e — quick end-to-end check: health + farms + workers count
    app.get("/api/debug/e2e", async () => {
        const db = await getDb();
        const h = await db.query("SELECT 1 as one").then(() => ({ db: "connected", type: db.type })).catch(e => ({ db: "error", error: String(e) }));
        const farms = await db.query("SELECT farm_id, name FROM farms ORDER BY created_at ASC").then(r => r.rows).catch(() => []);
        const workers = await db.query("SELECT farm_id, count(*) as cnt FROM workers GROUP BY farm_id").then(r => r.rows).catch(() => []);
        return { health: h, farms, workers_by_farm: workers, intake: "/intake", pwa: "/", admin: "/admin" };
    });
}
//# sourceMappingURL=cleanup.js.map