import { getDb } from "./db.js";
export async function listUnresolvedConflicts(farmId, dbClient) {
    const db = dbClient ?? (await getDb());
    const res = await db.query("SELECT * FROM events WHERE farm_id = $1 AND conflict_flag = true ORDER BY seq DESC", [farmId]);
    return res.rows;
}
export async function listCorrectionRequests(farmId, dbClient) {
    const db = dbClient ?? (await getDb());
    const res = await db.query("SELECT * FROM events WHERE farm_id = $1 AND correction_flag = true ORDER BY seq DESC", [farmId]);
    return res.rows;
}
//# sourceMappingURL=queries.js.map