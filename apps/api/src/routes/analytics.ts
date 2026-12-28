import type { FastifyInstance } from "fastify";
import { getDb } from "@tea-ledger/database";
import { getPayrollData } from "@tea-ledger/database";
import { computePayrollSheet, getWeekStartMonday, getWeekEndSaturday, addDays } from "@tea-ledger/core";

export async function analyticsRoutes(app: FastifyInstance) {
  // GET /api/farms/:farmId/analytics/summary?weekStart=2026-12-22
  app.get("/api/farms/:farmId/analytics/summary", async (req, reply) => {
    const { farmId } = req.params as { farmId: string };
    const qs = req.query as { weekStart?: string; week_start?: string; month?: string };
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const weekStart = qs.weekStart ?? qs.week_start ?? getWeekStartMonday(today);
    const weekEnd = getWeekEndSaturday(weekStart);
    const month = qs.month ?? today.slice(0, 7);
    const db = await getDb();

    // Week-to-date from payroll
    const data = await getPayrollData({ farmId, weekStart, weekEnd, dbClient: db as never });
    const sheet = computePayrollSheet({
      farmId, weekStart, weekEnd,
      status: data.status, lockedAt: data.lockedAt,
      workers: data.workers, plucksByWorker: data.plucksByWorker, pluckingDays: data.pluckingDays,
      rates: data.rates, adjustmentsByWorker: data.adjustmentsByWorker, priorAmountsByWorker: data.priorAmountsByWorker, firstWeekByWorker: data.firstWeekByWorker,
    });

    // Active vs Idle days this month: plucking_days
    let activeDays = 0, idleDays = 0;
    try {
      const pd = await db.query("SELECT is_plucking_day FROM plucking_days WHERE farm_id=$1 AND substr(date,1,7)=$2", [farmId, month]);
      for (const r of pd.rows as Array<{ is_plucking_day: boolean | number }>) {
        const isPlucking = r.is_plucking_day === true || r.is_plucking_day === 1 || (r.is_plucking_day as unknown) === "1";
        if (isPlucking) activeDays++; else idleDays++;
      }
      // If no explicit plucking_days entries, assume Mon-Sat are active unless marked
      if (pd.rows.length === 0) {
        // Count Mon-Sat days in month
        const [y, m] = month.split("-").map(Number);
        const daysInMonth = new Date(y, m, 0).getDate();
        for (let d = 1; d <= daysInMonth; d++) {
          const ds = `${month}-${String(d).padStart(2, "0")}`;
          const dow = new Date(ds + "T12:00:00+03:00").getDay(); // 0 Sun, 1 Mon etc
          if (dow >= 1 && dow <= 6) activeDays++; // Mon-Sat
        }
      }
    } catch {}

    // Avg daily harvest = total kg / active plucking days in week (or month if week has 0)
    const activePluckingDaysInWeek = data.pluckingDays.filter(d => d.isPluckingDay).length;
    const avgDaily = activePluckingDaysInWeek > 0 ? sheet.totals.totalKg / activePluckingDaysInWeek : 0;

    // Team attendance % = present shifts / scheduled shifts on active plucking days
    let scheduled = 0, presentShifts = 0;
    for (const line of sheet.lines) {
      scheduled += line.attendanceDenominator;
      presentShifts += line.daysWorked;
    }
    const attendancePct = scheduled > 0 ? (presentShifts / scheduled) * 100 : 0;

    // Also fetch monthly trend for sparkline (already available via monthly endpoint but include here)
    let monthly: unknown[] = [];
    try {
      const res = await db.query(
        `SELECT substr(business_date,1,7) as month, SUM(CAST(json_extract(payload,'$.kg_units') as INTEGER)) as kg_units, COUNT(DISTINCT json_extract(payload,'$.worker_id')) as workers
         FROM events WHERE farm_id=$1 AND event_type='pluck.logged' GROUP BY month ORDER BY month ASC LIMIT 12`, [farmId]);
      monthly = res.rows;
    } catch {}

    return {
      weekStart, weekEnd, month,
      weekToDate: { totalKg: sheet.totals.totalKg, totalKes: sheet.totals.totalAmountKes, pickerCount: sheet.totals.pickerCount, status: sheet.status },
      activeVsIdle: { activeDays, idleDays, month },
      avgDailyHarvest: Number(avgDaily.toFixed(1)),
      teamAttendance: Number(attendancePct.toFixed(1)),
      monthlyCount: (monthly as unknown[]).length,
    };
  });

  // GET /api/farms/:farmId/analytics/calendar?month=2026-12
  app.get("/api/farms/:farmId/analytics/calendar", async (req) => {
    const { farmId } = req.params as { farmId: string };
    const qs = req.query as { month?: string };
    const month = qs.month ?? new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" }).slice(0, 7);
    const db = await getDb();
    const [y, m] = month.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const days: Array<{ date: string; isPlucking: boolean; totalKg: number; pickerCount: number }> = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${month}-${String(d).padStart(2, "0")}`;
      let isPlucking = true;
      try {
        const pd = await db.query("SELECT is_plucking_day FROM plucking_days WHERE farm_id=$1 AND date=$2", [farmId, ds]);
        const row = (pd.rows as Array<{ is_plucking_day: boolean | number }>)[0];
        if (row) isPlucking = row.is_plucking_day === true || row.is_plucking_day === 1 || (row.is_plucking_day as unknown) === "1";
      } catch {}
      let totalKg = 0, pickerCount = 0;
      try {
        const ev = await db.query(
          `SELECT SUM(CAST(json_extract(payload,'$.kg_units') as INTEGER)) as kg_units, COUNT(DISTINCT json_extract(payload,'$.worker_id')) as pickers
           FROM events WHERE farm_id=$1 AND business_date=$2 AND event_type='pluck.logged' AND json_extract(payload,'$.present') != 'false'`, [farmId, ds]);
        const r = (ev.rows as Array<{ kg_units: string | null; pickers: string }>)[0];
        if (r?.kg_units) totalKg = Number(r.kg_units) / 10;
        pickerCount = Number(r?.pickers ?? 0);
      } catch {}
      days.push({ date: ds, isPlucking, totalKg, pickerCount });
    }
    return { month, days };
  });

  // GET /api/farms/:farmId/analytics/leaderboard?weekStart=2026-12-22 (Mon-Fri only)
  app.get("/api/farms/:farmId/analytics/leaderboard", async (req) => {
    const { farmId } = req.params as { farmId: string };
    const qs = req.query as { weekStart?: string; week_start?: string };
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const weekStart = qs.weekStart ?? qs.week_start ?? getWeekStartMonday(today);
    const weekEndFri = addDays(weekStart, 4); // Mon-Fri
    const db = await getDb();
    try {
      const res = await db.query(
        `SELECT json_extract(payload,'$.worker_id') as wid, SUM(CAST(json_extract(payload,'$.kg_units') as INTEGER)) as kg_units, COUNT(DISTINCT business_date) as days
         FROM events WHERE farm_id=$1 AND event_type='pluck.logged' AND json_extract(payload,'$.present') != 'false' AND business_date >= $2 AND business_date <= $3 GROUP BY wid ORDER BY kg_units DESC`, [farmId, weekStart, weekEndFri]);
      const rows = res.rows as Array<{ wid: string; kg_units: string; days: string }>;
      const workers = await db.query("SELECT worker_id, full_name FROM workers WHERE farm_id=$1", [farmId]);
      const nameMap = new Map((workers.rows as Array<{ worker_id: string; full_name: string }>).map(r => [r.worker_id, r.full_name]));
      const leaderboard = rows.map(r => ({
        worker_id: r.wid,
        name: nameMap.get(r.wid) ?? r.wid.slice(0, 6),
        totalKg: Number(r.kg_units ?? 0) / 10,
        days: Number(r.days),
        avgKgPerDay: Number(r.days) > 0 ? (Number(r.kg_units ?? 0) / 10) / Number(r.days) : 0,
      }));
      return { weekStart, weekEndFri, leaderboard };
    } catch (e) {
      return { weekStart, weekEndFri, leaderboard: [], error: String(e) };
    }
  });

  // GET /api/farms/:farmId/analytics/attendance?weekStart=
  app.get("/api/farms/:farmId/analytics/attendance", async (req) => {
    const { farmId } = req.params as { farmId: string };
    const qs = req.query as { weekStart?: string; week_start?: string };
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    const weekStart = qs.weekStart ?? qs.week_start ?? getWeekStartMonday(today);
    const weekEnd = getWeekEndSaturday(weekStart);
    const db = await getDb();
    const data = await getPayrollData({ farmId, weekStart, weekEnd, dbClient: db as never });
    const sheet = computePayrollSheet({
      farmId, weekStart, weekEnd,
      status: data.status, lockedAt: data.lockedAt,
      workers: data.workers, plucksByWorker: data.plucksByWorker, pluckingDays: data.pluckingDays,
      rates: data.rates, adjustmentsByWorker: data.adjustmentsByWorker, priorAmountsByWorker: data.priorAmountsByWorker, firstWeekByWorker: data.firstWeekByWorker,
    });
    const table = sheet.lines.map(l => ({
      worker_id: l.workerId,
      name: l.name,
      present: l.daysWorked,
      scheduled: l.attendanceDenominator,
      attendancePct: l.attendanceRate !== null ? Number((l.attendanceRate * 100).toFixed(1)) : null,
      totalKg: l.totalKg,
    }));
    return { weekStart, weekEnd, attendance: table };
  });

  // POST /api/farms/:farmId/seed-demo - create 10 workers + 1 week Mon-Sat demo kg (for reports PDF demo)
  app.post("/api/farms/:farmId/seed-demo", async (req, reply) => {
    const { farmId } = req.params as { farmId: string };
    const body = (req.body as { weekStart?: string; workers?: number }) ?? {};
    const weekStart = body.weekStart ?? getWeekStartMonday(new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Nairobi"}));
    const count = Math.min(Math.max(Number(body.workers ?? 10), 1), 20);
    const db = await getDb();
    const farmExists = await db.query("SELECT farm_id FROM farms WHERE farm_id=$1", [farmId]);
    if ((farmExists.rows as unknown[]).length===0) return reply.status(404).send({error:"farm not found"});
    const names = ["Achieng","Kipchoge","Chebet","Kiprono","Jepkoech","Wafula","Otieno","Muthoni","Kamau","Naliaka","Kiplagat","Cherono","Barasa","Wanjiku","Kiptoo","Akinyi","Mureithi","Njeri","Korir","Mutua"];
    const { randomUUID } = await import("node:crypto");
    let created = 0;
    const workerIds: Array<{id:string; name:string}> = [];
    for (let i=0;i<count;i++) {
      const name = names[i % names.length] + (i >= names.length ? ` ${i+1}` : "");
      const phone = `+2547${String(10000000 + Math.floor(Math.random()*89999999)).padStart(8,"0").slice(0,8)}`;
      const wid = randomUUID();
      try {
        await db.query("INSERT INTO workers (worker_id, farm_id, full_name, phone_e164, status, verified, consent_at, consent_author) VALUES ($1,$2,$3,$4,'active',1,datetime('now'),$5)", [wid, farmId, name, phone, "seed-demo"]);
        // employment
        await db.query("INSERT INTO employment_periods (id, worker_id, farm_id, start_date, end_date) VALUES ($1,$2,$3,$4,NULL)", [randomUUID(), wid, farmId, weekStart]);
        workerIds.push({id:wid, name});
        created++;
      } catch(e:any){ /* ignore dup phone */ }
    }
    // Add kg for Mon-Sat (6 days)
    const kgFor = (i:number, day:number) => {
      // varied: 8-25kg, with some absent (5%), some low (10%), Saturday slightly less
      if (Math.random() < 0.05) return null; // absent
      const base = 12 + Math.random()*13 + (i%3)*2;
      const satFactor = day===5 ? 0.7 : 1;
      return Math.round(base * satFactor * 10) / 10;
    };
    let events = 0;
    for (let d=0; d<6; d++) {
      const date = addDays(weekStart, d);
      // Ensure plucking day
      try { await db.query("INSERT INTO plucking_days (farm_id, date, is_plucking_day, confirmed) VALUES ($1,$2,1,1) ON CONFLICT(farm_id,date) DO UPDATE SET is_plucking_day=1", [farmId, date]); } catch {}
      for (const w of workerIds) {
        const kg = kgFor(workerIds.indexOf(w), d);
        const present = kg !== null;
        const kgUnits = kg !== null ? Math.round(kg*10) : null;
        const evId = randomUUID();
        const payload = present ? { worker_id: w.id, kg_units: kgUnits, present:true } : { worker_id: w.id, present:false, absent:true };
        try {
          await db.query("INSERT INTO events (event_id, farm_id, device_id, author, event_type, payload, business_date, client_timestamp) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [evId, farmId, randomUUID(), "seed-demo", "pluck.logged", JSON.stringify(payload), date, new Date().toISOString()]);
          events++;
        } catch {}
      }
      // day.confirmed
      try { await db.query("INSERT INTO events (event_id, farm_id, device_id, author, event_type, payload, business_date, client_timestamp) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [randomUUID(), farmId, randomUUID(), "seed-demo", "day.confirmed", JSON.stringify({date}), date, new Date().toISOString()]); } catch {}
    }
    // Also backfill 5 prior months so Monthly Harvest & Wage Trend shows 6 bars like screenshots (demo preview)
    const monthsBack = 5;
    for (let mb = 1; mb <= monthsBack; mb++) {
      const d = new Date(weekStart + "T12:00:00+03:00");
      d.setMonth(d.getMonth() - mb);
      const midMonth = d.toISOString().slice(0,7) + "-15";
      const seasonal = 0.8 + Math.random()*0.4 + (mb===1 ? 0.15 : mb===4 ? -0.15 : 0);
      for (const w of workerIds) {
        for (let k=0;k<6;k++) { // 6 plucking days that month
          const dayOffset = k*4 + Math.floor(Math.random()*3);
          const ds = new Date(midMonth+"T12:00:00+03:00"); ds.setDate(5+dayOffset);
          const dsStr = ds.toISOString().slice(0,10);
          const kg = Math.round((10 + Math.random()*14) * seasonal * 10)/10;
          try { await db.query("INSERT INTO events (event_id, farm_id, device_id, author, event_type, payload, business_date, client_timestamp) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [randomUUID(), farmId, randomUUID(), "seed-demo-backfill","pluck.logged", JSON.stringify({worker_id:w.id, kg_units: Math.round(kg*10), present:true}), dsStr, new Date().toISOString()]); events++; } catch {}
        }
      }
    }
    // Mark week as open (pay_weeks entry for payroll to see)
    try { await db.query("INSERT INTO pay_weeks (farm_id, week_start, week_end, status) VALUES ($1,$2,$3,'open') ON CONFLICT(farm_id, week_start) DO NOTHING", [farmId, weekStart, addDays(weekStart,5)]); } catch {}
    return { ok:true, weekStart, weekEnd: addDays(weekStart,5), createdWorkers: created, events, workerIds: workerIds.slice(0,3) };
  });
}

