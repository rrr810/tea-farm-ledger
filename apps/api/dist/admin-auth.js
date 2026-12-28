import { getDb } from "@tea-ledger/database";
/**
 * Sensitive worker identity endpoints are deliberately separate from the
 * supervisor/public worker list. They require a non-expired owner/admin
 * session bound to the requested farm and always fail closed.
 */
export async function requireAdminForFarm(req, reply, farmId) {
    const authorization = String(req.headers.authorization ?? "");
    const token = authorization.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
        await reply.status(401).send({ error: "admin authentication required" });
        return null;
    }
    const db = await getDb();
    const result = await db.query(`SELECT s.expires_at, u.user_id, u.username, u.role, u.farm_id
       FROM sessions s
       JOIN users u ON u.user_id=s.user_id
      WHERE s.token=$1
      LIMIT 1`, [token]);
    const session = result.rows[0];
    if (!session || new Date(session.expires_at).getTime() <= Date.now()) {
        await reply.status(401).send({ error: "admin session is invalid or expired" });
        return null;
    }
    if (session.role !== "admin" || session.farm_id !== farmId) {
        await reply.status(403).send({ error: "admin access is not authorized for this farm" });
        return null;
    }
    return {
        userId: session.user_id,
        username: session.username,
        role: "admin",
        farmId: session.farm_id,
    };
}
export async function requireAdminAnyFarm(req, reply) {
    const authorization = String(req.headers.authorization ?? "");
    const token = authorization.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
        await reply.status(401).send({ error: "admin authentication required" });
        return null;
    }
    const db = await getDb();
    const result = await db.query(`SELECT s.expires_at, u.user_id, u.username, u.role, u.farm_id
       FROM sessions s
       JOIN users u ON u.user_id=s.user_id
      WHERE s.token=$1
      LIMIT 1`, [token]);
    const session = result.rows[0];
    if (!session || new Date(session.expires_at).getTime() <= Date.now()) {
        await reply.status(401).send({ error: "admin session is invalid or expired" });
        return null;
    }
    if (session.role !== "admin") {
        await reply.status(403).send({ error: "admin access is not authorized" });
        return null;
    }
    return {
        userId: session.user_id,
        username: session.username,
        role: "admin",
        farmId: session.farm_id,
    };
}
//# sourceMappingURL=admin-auth.js.map