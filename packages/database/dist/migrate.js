import { readFile, readdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getDb, closeDb } from "./db.js";
const __dirname = dirname(fileURLToPath(import.meta.url));
function toTursoDDL(sql) {
    // Postgres -> SQLite/Turso — keep SQLite-compatible
    return sql
        .replace(/\bTIMESTAMPTZ\b/gi, "TEXT")
        .replace(/\bTIMESTAMP\b/gi, "TEXT")
        .replace(/\bJSONB\b/gi, "TEXT")
        .replace(/\bJSON\b/gi, "TEXT")
        .replace(/\bBYTEA\b/gi, "BLOB")
        .replace(/\bUUID\b/gi, "TEXT")
        .replace(/DEFAULT NOW\(\)/gi, "DEFAULT (datetime('now'))")
        .replace(/seq BIGSERIAL UNIQUE,/gi, "seq INTEGER UNIQUE,")
        .replace(/\bBIGSERIAL\b/gi, "INTEGER")
        .replace(/\bSERIAL\b/gi, "INTEGER")
        .replace(/::jsonb/g, "")
        .replace(/::text/g, "")
        .replace(/\bTEXT\[\]/gi, "TEXT")
        .replace(/'\{\}'::TEXT/g, "'{}'")
        .replace(/ON CONFLICT DO NOTHING/g, "OR IGNORE");
}
export async function runMigrations(db) {
    const client = db ?? (await getDb());
    const clientType = client.type;
    const isPglite = clientType === "pglite";
    const isTurso = clientType === "turso";
    const createMigrationsTable = isTurso
        ? `CREATE TABLE IF NOT EXISTS _migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, applied_at TEXT DEFAULT (datetime('now')))`
        : `
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
    await client.query(createMigrationsTable);
    const candidates = [
        join(__dirname, "../migrations"),
        join(__dirname, "../../migrations"),
        join(process.cwd(), "packages/database/migrations"),
    ];
    let files = [];
    let baseDir = "";
    for (const dir of candidates) {
        try {
            files = await readdir(dir);
            baseDir = dir;
            break;
        }
        catch { }
    }
    files = files.filter((f) => f.endsWith(".sql")).sort();
    for (const f of files) {
        let sql = await readFile(join(baseDir, f), "utf-8");
        if (isTurso)
            sql = toTursoDDL(sql);
        else {
            // PGlite/Postgres cannot parse SQLite-only AUTOINCREMENT — normalize for tests
            sql = sql.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, "SERIAL PRIMARY KEY");
        }
        await apply(client, f, sql);
    }
    if (isPglite) {
        console.log("⚠️  Using PGlite embedded DB — data is ephemeral (demo only). For persistence set DATABASE_URL and USE_PGLITE=false");
    }
    if (isTurso)
        console.log("✓ Turso migrations applied");
}
async function apply(client, name, sql) {
    const existing = await client.query("SELECT name FROM _migrations WHERE name = $1", [name]);
    if (existing.rows.length > 0)
        return;
    console.log(`Applying migration ${name}...`);
    if (!sql.trim())
        return;
    const ctype = client.type;
    if (ctype === "turso") {
        // Turso/libSQL: execute whole file statement by statement, ignore errors for IF NOT EXISTS
        const statements = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
        for (const stmt of statements) {
            if (!stmt)
                continue;
            try {
                await client.query(stmt);
            }
            catch (e) {
                if (!String(e.message).includes("already exists"))
                    console.warn("migrate warn", e.message?.slice(0, 120));
            }
        }
    }
    else {
        const maybePglite = client;
        if (maybePglite.raw && typeof maybePglite.raw.exec === "function") {
            await maybePglite.raw.exec(sql);
        }
        else if (maybePglite.type === "pglite") {
            const statements = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
            for (const stmt of statements) {
                if (stmt)
                    await client.query(stmt);
            }
        }
        else {
            await client.query(sql);
        }
    }
    await client.query("INSERT INTO _migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [name]);
}
if (import.meta.url === `file://${process.argv[1]}`) {
    runMigrations()
        .then(async () => { console.log("Migrations complete"); await closeDb(); process.exit(0); })
        .catch(async (e) => { console.error(e); await closeDb(); process.exit(1); });
}
//# sourceMappingURL=migrate.js.map