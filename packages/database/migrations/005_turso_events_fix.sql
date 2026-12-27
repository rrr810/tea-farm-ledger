-- 005_turso_events_fix: ensure events and dependencies exist on Turso/SQLite (re-apply if 001 partially failed)
CREATE TABLE IF NOT EXISTS farms (
  farm_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  role TEXT NOT NULL CHECK (role IN ('admin','supervisor')),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS workers (
  worker_id TEXT PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  full_name TEXT NOT NULL,
  phone_e164 TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  verified INTEGER DEFAULT 0,
  consent_at TEXT,
  consent_author TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS employment_periods (
  id TEXT PRIMARY KEY,
  worker_id TEXT REFERENCES workers(worker_id),
  farm_id TEXT REFERENCES farms(farm_id),
  start_date TEXT NOT NULL,
  end_date TEXT,
  end_reason TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS plucking_days (
  farm_id TEXT REFERENCES farms(farm_id),
  date TEXT NOT NULL,
  is_plucking_day INTEGER NOT NULL DEFAULT 1,
  reason TEXT,
  confirmed INTEGER DEFAULT 0,
  confirmed_at TEXT,
  PRIMARY KEY (farm_id, date)
);
CREATE TABLE IF NOT EXISTS rates (
  farm_id TEXT REFERENCES farms(farm_id),
  effective_from TEXT NOT NULL,
  rate_cents_per_kg INTEGER NOT NULL CHECK (rate_cents_per_kg >= 0),
  PRIMARY KEY (farm_id, effective_from)
);
CREATE TABLE IF NOT EXISTS events (
  event_id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(farm_id),
  device_id TEXT,
  author TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '{}',
  business_date TEXT NOT NULL,
  client_timestamp TEXT NOT NULL,
  server_received_at TEXT NOT NULL DEFAULT (datetime('now')),
  seq INTEGER UNIQUE,
  correction_flag INTEGER DEFAULT 0,
  conflict_flag INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_events_farm_seq ON events(farm_id, seq);
CREATE INDEX IF NOT EXISTS idx_events_business_date ON events(farm_id, business_date);
CREATE TABLE IF NOT EXISTS pay_weeks (
  farm_id TEXT REFERENCES farms(farm_id),
  week_start TEXT NOT NULL,
  week_end TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','locked')),
  locked_at TEXT,
  PRIMARY KEY (farm_id, week_start)
);
CREATE TABLE IF NOT EXISTS payroll_lines (
  farm_id TEXT REFERENCES farms(farm_id),
  week_start TEXT NOT NULL,
  worker_id TEXT REFERENCES workers(worker_id),
  kg_units INTEGER NOT NULL,
  rate_snapshot TEXT,
  amount_cents INTEGER NOT NULL,
  flags TEXT DEFAULT '{}',
  PRIMARY KEY (farm_id, week_start, worker_id)
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(user_id),
  farm_id TEXT REFERENCES farms(farm_id),
  role TEXT NOT NULL CHECK (role IN ('admin','supervisor')),
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sms_messages (
  id TEXT PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  type TEXT NOT NULL,
  to_phone TEXT NOT NULL,
  body TEXT NOT NULL,
  segments INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','delivered')),
  provider_id TEXT,
  cost_estimate_cents INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  job_key TEXT
);
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  farm_id TEXT REFERENCES farms(farm_id),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
