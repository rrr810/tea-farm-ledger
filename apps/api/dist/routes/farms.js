import { getDb } from "@tea-ledger/database";
import { randomUUID } from "node:crypto";
export async function farmsRoutes(app) {
    app.post("/api/farms", async (req, reply) => {
        const body = req.body;
        const name = body?.name ?? body?.farmName;
        if (!name)
            return reply.status(400).send({ error: "name required" });
        const ownerName = body.owner_name ?? body.ownerName;
        const ownerPhoneRaw = body.owner_phone ?? body.ownerPhone ?? "+254711571248";
        const farmId = randomUUID();
        const db = await getDb();
        await db.query("INSERT INTO farms (farm_id, name) VALUES ($1,$2)", [farmId, name]);
        try {
            await db.query("INSERT INTO rates (farm_id, effective_from, rate_cents_per_kg) VALUES ($1,'2020-01-01',900) ON CONFLICT DO NOTHING", [farmId]);
        }
        catch { }
        // Store owner in farm_settings — ensure table exists (Turso cold DB may lack it)
        if (ownerPhoneRaw) {
            const settings = JSON.stringify({ ownerName: ownerName ?? "Peter Rugut", ownerPhone: ownerPhoneRaw, farmName: name });
            const ensure = "CREATE TABLE IF NOT EXISTS farm_settings (farm_id TEXT PRIMARY KEY, settings TEXT NOT NULL DEFAULT '{}', updated_at TEXT DEFAULT (datetime('now')))";
            try {
                await db.query(ensure);
            }
            catch { }
            // Turso uses TEXT not JSONB, no ::jsonb cast
            const isTurso = db.type === "turso";
            const sql = isTurso
                ? "INSERT INTO farm_settings (farm_id, settings) VALUES ($1,$2) ON CONFLICT(farm_id) DO UPDATE SET settings=excluded.settings"
                : "INSERT INTO farm_settings (farm_id, settings) VALUES ($1,$2::jsonb) ON CONFLICT (farm_id) DO UPDATE SET settings=$2::jsonb";
            try {
                await db.query(sql, [farmId, settings]);
            }
            catch (e) {
                console.warn("farm_settings insert warn", e.message?.slice(0, 120));
            }
        }
        // Only auto-create supervisor if PIN explicitly supplied (Admin creates supervisor separately via Settings)
        let supervisorCreds = null;
        const pinExplicit = body.supervisor_pin;
        const usernameRaw = body.supervisor_username ?? "supervisor";
        if (pinExplicit) {
            try {
                const { hashSupervisorPassword, normalizeSupervisorUsername } = await import("../supervisor-auth.js");
                const norm = normalizeSupervisorUsername(usernameRaw);
                const pinToUse = pinExplicit;
                if (norm.ok) {
                    const hash = await hashSupervisorPassword(pinToUse);
                    const userId = randomUUID();
                    await db.query("INSERT INTO users (user_id, farm_id, role, username, password_hash) VALUES ($1,$2,'supervisor',$3,$4)", [userId, farmId, norm.value, hash]);
                    supervisorCreds = { username: norm.value, pin: pinToUse, user_id: userId };
                }
            }
            catch { }
        }
        return { farm_id: farmId, name, owner_phone: ownerPhoneRaw, supervisor: supervisorCreds };
    });
    app.put("/api/farms/:farmId", async (req, reply) => {
        const { farmId } = req.params;
        const body = req.body;
        if (!body?.name)
            return reply.status(400).send({ error: "name required" });
        const db2 = await getDb();
        await db2.query("UPDATE farms SET name=$2 WHERE farm_id=$1", [farmId, body.name]);
        if (body.owner_phone || body.ownerPhone || body.owner_name) {
            const settingsPatch = {};
            if (body.name)
                settingsPatch.farmName = body.name;
            if (body.owner_name)
                settingsPatch.ownerName = body.owner_name;
            if (body.owner_phone || body.ownerPhone)
                settingsPatch.ownerPhone = body.owner_phone ?? body.ownerPhone;
            const ensure2 = "CREATE TABLE IF NOT EXISTS farm_settings (farm_id TEXT PRIMARY KEY, settings TEXT NOT NULL DEFAULT '{}', updated_at TEXT DEFAULT (datetime('now')))";
            try {
                await db2.query(ensure2);
            }
            catch { }
            let merged = settingsPatch;
            try {
                const cur = await db2.query("SELECT settings FROM farm_settings WHERE farm_id=$1", [farmId]);
                if (cur.rows.length) {
                    try {
                        const r = cur.rows[0];
                        const existing = typeof r.settings === 'string' ? JSON.parse(r.settings) : r.settings;
                        merged = { ...existing, ...settingsPatch };
                    }
                    catch { }
                }
            }
            catch { }
            const isTurso2 = db2.type === "turso";
            const sql2 = isTurso2
                ? "INSERT INTO farm_settings (farm_id, settings) VALUES ($1,$2) ON CONFLICT(farm_id) DO UPDATE SET settings=excluded.settings"
                : "INSERT INTO farm_settings (farm_id, settings) VALUES ($1,$2::jsonb) ON CONFLICT (farm_id) DO UPDATE SET settings=$2::jsonb";
            try {
                await db2.query(sql2, [farmId, JSON.stringify(merged)]);
            }
            catch { }
        }
        return { ok: true, farm_id: farmId, name: body.name };
    });
    app.get("/api/farms", async () => {
        const db = await getDb();
        const res = await db.query("SELECT farm_id, name, created_at FROM farms ORDER BY created_at ASC");
        return { farms: res.rows };
    });
}
//# sourceMappingURL=farms.js.map