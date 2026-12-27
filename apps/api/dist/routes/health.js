import { getDb } from "@tea-ledger/database";
export async function healthRoutes(app) {
    app.get("/health", async () => {
        return { ok: true, tz: "Africa/Nairobi", demo: process.env.USE_PGLITE === "true" };
    });
    app.get("/api/health", async () => {
        const db = await getDb();
        try {
            await db.query("SELECT 1");
            return { ok: true, db: "connected", type: db.type, demo: process.env.USE_PGLITE === "true" ? "ephemeral — resets on restart" : "persistent" };
        }
        catch (e) {
            return { ok: false, db: "error", error: String(e) };
        }
    });
}
//# sourceMappingURL=health.js.map