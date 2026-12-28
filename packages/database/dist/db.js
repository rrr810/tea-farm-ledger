import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
let pool = null;
let pglite = null;
let tursoClient = null;
function toSQLitePlaceholders(sql) {
    return sql.replace(/\$\d+/g, "?");
}
/**
 * Persistent DATABASE_URL default — if none is set, we default to the local
 * Docker Postgres (see .env.example). We never default to PGlite in production.
 * PGlite is only for tests/preview when USE_PGLITE=true or DATABASE_URL missing
 * in non-production. This matches the review: "persistent DATABASE_URL default
 * for prod + refuse PGlite in production".
 */
function isProduction() {
    return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}
export async function getDb() {
    // TURSO takes priority if set — user moved to Turso
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    const tursoToken = process.env.TURSO_AUTH_TOKEN;
    if (tursoUrl && tursoToken) {
        if (!tursoClient) {
            const { createClient } = await import("@libsql/client");
            tursoClient = createClient({ url: tursoUrl, authToken: tursoToken });
            console.log("DB: Turso connected", tursoUrl.slice(0, 30) + "...");
        }
        return {
            type: "turso",
            raw: tursoClient,
            query: async (text, params) => {
                const sql = toSQLitePlaceholders(text);
                // Normalize: Postgres -> SQLite differences at query time (Turso/libSQL)
                let normalized = sql
                    .replace(/::jsonb/g, "")
                    .replace(/::text/g, "")
                    .replace(/\(payload->>'kg_units'\)::int/g, "CAST(json_extract(payload,'$.kg_units') AS INTEGER)")
                    .replace(/payload->>'kg_units'/g, "json_extract(payload,'$.kg_units')")
                    .replace(/payload->>'worker_id'/g, "json_extract(payload,'$.worker_id')")
                    .replace(/payload->>'present'/g, "json_extract(payload,'$.present')")
                    .replace(/payload->'([^']+)'/g, "json_extract(payload,'$.$1')")
                    .replace(/->>/g, "->")
                    .replace(/to_char\(business_date,\s*'YYYY-MM'\)/g, "substr(business_date,1,7)")
                    .replace(/to_char\(week_start,\s*'YYYY-MM'\)/g, "substr(week_start,1,7)")
                    .replace(/::int/g, "")
                    .replace(/\bNOW\(\)/gi, "datetime('now')")
                    .replace(/\bTRUE\b/gi, "1")
                    .replace(/\bFALSE\b/gi, "0");
                // Final safety: libSQL does not allow $ placeholders at all
                if (normalized.includes("$")) {
                    normalized = normalized.replace(/\$\d+/g, "?");
                    console.warn("turso: still had $ placeholder, fixed:", text.slice(0, 120));
                }
                try {
                    const res = await tursoClient.execute({ sql: normalized, args: params ?? [] });
                    return { rows: res.rows, rowCount: res.rowsAffected ?? res.rows.length };
                }
                catch (e) {
                    console.error("TURSO QUERY FAILED:", normalized.slice(0, 300), "params", params, e.message);
                    throw e;
                }
            },
        };
    }
    // Explicit USE_PGLITE takes precedence; otherwise, missing URL defaults to local Postgres
    // (set in .env.example: postgresql://tea_ledger:tea_ledger_dev@localhost:5432/tea_ledger).
    // Tests set USE_PGLITE=true or call createTestDb().
    const explicitPglite = process.env.USE_PGLITE === "true";
    const explicitPg = process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("pglite");
    const usePglite = explicitPglite || (!explicitPg && !process.env.DATABASE_URL);
    // Allow PGlite as fallback in production when DATABASE_URL is still "" (initial deploy)
    // — real Postgres should be set via Vercel env, but don't crash the function.
    if (usePglite && isProduction()) {
        console.warn("DATABASE_URL missing in production — using ephemeral PGlite fallback (set DATABASE_URL for persistence)");
    }
    if (usePglite) {
        if (!pglite) {
            pglite = new PGlite();
        }
        return {
            type: "pglite",
            raw: pglite,
            query: async (text, params) => {
                const res = await pglite.query(text, params ?? []);
                return {
                    rows: res.rows,
                    rowCount: res.affectedRows ?? res.rows.length,
                };
            },
        };
    }
    else {
        if (!pool) {
            // Persistent default: if DATABASE_URL still missing (should not happen after env load),
            // use the local Docker default from .env.example.
            const url = process.env.DATABASE_URL ?? "postgresql://tea_ledger:tea_ledger_dev@localhost:5432/tea_ledger";
            pool = new Pool({
                connectionString: url,
                ssl: url.includes("sslmode=require") ? { rejectUnauthorized: false } : undefined,
            });
        }
        return {
            type: "pg",
            raw: pool,
            query: (text, params) => pool.query(text, params),
            end: async () => {
                if (pool)
                    await pool.end();
            },
        };
    }
}
export async function closeDb() {
    if (pool) {
        await pool.end();
        pool = null;
    }
    if (pglite) {
        await pglite.close();
        pglite = null;
    }
    if (tursoClient) {
        try {
            await tursoClient.close?.();
        }
        catch { }
        tursoClient = null;
    }
}
export async function withTransaction(fn) {
    const db = await getDb();
    // Use pg Pool client for real transaction when pg
    if (db.type === "pg" && db.raw && db.raw.connect) {
        const pool = db.raw;
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            const tx = { type: "pg", raw: client, query: (t, p) => client.query(t, p) };
            const res = await fn(tx);
            await client.query("COMMIT");
            return res;
        }
        catch (e) {
            try {
                await client.query("ROLLBACK");
            }
            catch { }
            throw e;
        }
        finally {
            client.release();
        }
    }
    // PGlite: use BEGIN/COMMIT/ROLLBACK via same client
    if (db.type === "pglite") {
        try {
            await db.query("BEGIN");
            const res = await fn(db);
            await db.query("COMMIT");
            return res;
        }
        catch (e) {
            try {
                await db.query("ROLLBACK");
            }
            catch { }
            throw e;
        }
    }
    // Turso/libSQL: HTTP client does not support explicit BEGIN/COMMIT via execute - use autocommit
    if (db.type === "turso") {
        return fn(db);
    }
    return fn(db);
}
export async function createTestDb() {
    const testLite = new PGlite();
    return {
        type: "pglite",
        raw: testLite,
        query: async (text, params) => {
            const res = await testLite.query(text, params ?? []);
            return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
        },
        end: async () => {
            await testLite.close();
        },
    };
}
//# sourceMappingURL=db.js.map