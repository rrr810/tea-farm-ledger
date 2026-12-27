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