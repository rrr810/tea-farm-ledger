-- 006_turso_missing_tables: Turso fix omitted adjustments/payments/sms_jobs/farm_settings/payments etc (were in 001 but not in 005)
CREATE TABLE IF NOT EXISTS adjustments (
  id TEXT PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  worker_id TEXT REFERENCES workers(worker_id),
  week_start TEXT NOT NULL,
  kg_units INTEGER NOT NULL,
  rate_cents_per_kg INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS payments (
  farm_id TEXT REFERENCES farms(farm_id),
  worker_id TEXT REFERENCES workers(worker_id),
  week_start TEXT NOT NULL,
  mpesa_code TEXT,
  paid_at TEXT,
  reference TEXT UNIQUE,
  PRIMARY KEY (farm_id, worker_id, week_start)
);
CREATE TABLE IF NOT EXISTS farm_settings (
  farm_id TEXT PRIMARY KEY REFERENCES farms(farm_id),
  settings TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sms_jobs (
  job_key TEXT PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  type TEXT NOT NULL,
  scheduled_for TEXT NOT NULL,
  executed_at TEXT,
  status TEXT NOT NULL DEFAULT 'queued'
);
CREATE TABLE IF NOT EXISTS supervisor_login_throttles (
  farm_id TEXT NOT NULL,
  username TEXT NOT NULL,
  fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_fail_at TEXT,
  PRIMARY KEY (farm_id, username)
);
