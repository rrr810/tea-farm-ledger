import { Dexie } from "dexie";
import type { Table } from "dexie";
export type OutboxEvent = { event_id: string; farm_id: string; payload: unknown; createdAt: string; type: string };
export type LocalWorker = { worker_id: string; farm_id: string; full_name: string; phone_e164: string; status: string; verified: boolean; consent_at: string; consent_author: string };
export type EmploymentPeriodLocal = { id: string; worker_id: string; farm_id: string; start_date: string; end_date: string | null };
export type DailyEntryLocal = { id: string; date: string; worker_id: string; worker_name: string; farm_id: string; kgUnits: number; present: boolean; isPluckingDay: boolean; reason?: string };
export class LedgerDB extends Dexie {
  outbox!: Table<OutboxEvent, string>;
  workers!: Table<LocalWorker, string>;
  employment!: Table<EmploymentPeriodLocal, string>;
  daily!: Table<DailyEntryLocal, string>;
  meta!: Table<{ key: string; value: unknown }, string>;
  constructor() {
    super("tea-farm-ledger");
    this.version(2).stores({
      outbox: "event_id, farm_id",
      workers: "worker_id, farm_id",
      employment: "id, worker_id",
      daily: "id, date, worker_id",
      meta: "key",
    });
    // v3: farm-isolated daily + employment farm_id index — fixes cross-farm leak (kilima showing kim)
    this.version(3).stores({
      outbox: "event_id, farm_id",
      workers: "worker_id, farm_id",
      employment: "id, worker_id, farm_id",
      daily: "id, date, worker_id, farm_id",
      meta: "key",
    }).upgrade(async (tx) => {
      // Purge stale cross-farm daily entries that had no farm_id (pre-v3) — they would leak across farms
      try {
        const allDaily = await tx.table("daily").toArray();
        const stale = allDaily.filter((d: any) => !d.farm_id);
        if (stale.length) await tx.table("daily").bulkDelete(stale.map((d: any) => d.id));
      } catch {}
    });
  }
}
export const db = new LedgerDB();
export function todayEAT(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
}
