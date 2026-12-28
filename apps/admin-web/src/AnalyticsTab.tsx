import { useEffect, useState } from "react";
import { api } from "./api.js";

type Tab = "owner" | "dev";

function ymdInNairobi(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
}
function mondayOf(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00+03:00");
  const day = d.getDay(); const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return ymdInNairobi(d);
}
function formatKES(n: number) {
  return n.toLocaleString("en-KE");
}

// Polished farm dashboard inspired by Agriculture Analytics screenshots
export function AnalyticsTab({ farmId }: { farmId: string }) {
  const [tab, setTab] = useState<Tab>("owner");
  const [summary, setSummary] = useState<any>(null);
  const [monthly, setMonthly] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [calendar, setCalendar] = useState<any[]>([]);
  const [smsLog, setSmsLog] = useState<any[]>([]);
  const [rates, setRates] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [weekStart, setWeekStart] = useState(mondayOf(ymdInNairobi(new Date())));
  const [month, setMonth] = useState(ymdInNairobi(new Date()).slice(0, 7));
  const [seeding, setSeeding] = useState(false);

  async function load() {
    if (!farmId) return;
    try {
      setMsg("");
      const [s, m, lb, at, cal, sms, ra] = await Promise.all([
        fetch(`/api/farms/${farmId}/analytics/summary?weekStart=${weekStart}`).then(r => r.json()).catch(() => null),
        api.monthly(farmId).catch(() => ({ monthly: [] })),
        fetch(`/api/farms/${farmId}/analytics/leaderboard?weekStart=${weekStart}`).then(r => r.json()).catch(() => ({ leaderboard: [] })),
        fetch(`/api/farms/${farmId}/analytics/attendance?weekStart=${weekStart}`).then(r => r.json()).catch(() => ({ attendance: [] })),
        fetch(`/api/farms/${farmId}/analytics/calendar?month=${month}`).then(r => r.json()).catch(() => ({ days: [] })),
        api.smsLog(farmId).catch(() => ({ messages: [] })),
        api.rates(farmId).catch(() => ({ rates: [] })),
      ]);
      setSummary(s); setMonthly((m as any).monthly ?? []); setLeaderboard((lb as any).leaderboard ?? []); setAttendance((at as any).attendance ?? []); setCalendar((cal as any).days ?? []); setSmsLog((sms as any).messages ?? []); setRates((ra as any).rates ?? []);
    } catch (e: any) { setMsg(String(e.message ?? e)); }
  }
  useEffect(() => { load(); }, [farmId, weekStart, month]);

  async function doSeed() {
    if (!confirm(`Seed ${farmId.slice(0, 8)} (${weekStart} Mon–Sat) with 10 random workers + realistic kg?\n\nThis creates demo data for reports & analytics preview. Safe to run — adds workers, does not delete.`)) return;
    setSeeding(true);
    try {
      const r = await fetch(`/api/farms/${farmId}/seed-demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("admin_token") ?? ""}` },
        body: JSON.stringify({ weekStart }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? r.statusText);
      setMsg(`✅ Seeded ${d.createdWorkers} workers, ${d.events} pluck events for ${d.weekStart}→${d.weekEnd}. Refreshing dashboard...`);
      setTimeout(load, 400);
    } catch (e: any) { setMsg(`Seed failed: ${String(e.message ?? e)}. Try login again as admin.`); }
    finally { setSeeding(false); }
  }

  return <div style={{ display: "flex", flexDirection: "column", gap: 14, fontFamily: "Inter, system-ui, -apple-system, Segoe UI, sans-serif" }}>
    {/* Header bar like SlideTeam / Bold BI examples: title + filters + actions */}
    <div style={{ background: "white", border: "1px solid #E3E9E3", borderRadius: 16, padding: "12px 14px", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 10px rgba(15,45,30,0.04)" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ background: "#0F2D1E", color: "white", padding: "6px 10px", borderRadius: 10, fontWeight: 900, fontSize: 11, letterSpacing: 0.6 }}>ANALYTICS</div>
        <div>
          <div style={{ fontWeight: 900, color: "#0F2D1E", fontSize: 13, lineHeight: 1 }}>Farm Performance Dashboard</div>
          <div style={{ fontSize: 11, color: "#6B7D6B" }}>Week starts Monday · Mon–Fri fair avg · Saturday handled separately · Subtle badges, no red alarms</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#1B4332", display: "flex", alignItems: "center", gap: 6 }}>Week Mon <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #C8DCC8", fontSize: 12 }} /></label>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#1B4332", display: "flex", alignItems: "center", gap: 6 }}>Month <input type="month" value={month} onChange={e => setMonth(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #C8DCC8", fontSize: 12 }} /></label>
        <button onClick={load} style={{ background: "#1B4332", color: "white", border: 0, padding: "7px 12px", borderRadius: 10, fontSize: 12, fontWeight: 800, cursor: "pointer" }}>↻ Refresh</button>
      </div>
    </div>

    {/* Demo seed CTA — prominent like “Add 10 random workers” user asked */}
    <div style={{ background: "linear-gradient(135deg,#F1F8E1 0%,#FFFFFF 60%,#E8F5E9 100%)", border: "1px solid #C5E1A5", borderRadius: 16, padding: "12px 14px", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ width: 36, height: 36, borderRadius: 12, background: "#2E7D32", color: "white", display: "grid", placeItems: "center", fontSize: 18 }}>🌱</div>
        <div>
          <div style={{ fontWeight: 900, color: "#1B4332", fontSize: 12 }}>See how reports look with data — add 10 demo workers</div>
          <div style={{ fontSize: 11, color: "#4A6350", maxWidth: 520 }}>Creates 10 Kenyan pickers (Achieng, Kipchoge, Chebet…) + Mon–Sat kg per day (8–25kg, some absent, Sat lighter) for week <b>{weekStart}</b>. Then charts, leaderboard & register PDF fill instantly. Safe — doesn’t delete your real workers.</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={doSeed} disabled={seeding} style={{ background: seeding ? "#A5D6A7" : "#2E7D32", color: "white", border: 0, padding: "10px 14px", borderRadius: 12, fontWeight: 900, fontSize: 12, cursor: seeding ? "wait" : "pointer", minWidth: 180, boxShadow: "0 4px 12px rgba(46,125,50,0.25)" }}>{seeding ? "Seeding..." : "🌱 Add 10 random workers →"}</button>
        <a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background: "white", border: "1.5px solid #1B4332", color: "#1B4332", padding: "10px 14px", borderRadius: 12, fontWeight: 900, fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>📄 Weekly PDF (cyber, large)</a>
        <a href={`/api/farms/${farmId}/register/${weekStart}?format=csv`} style={{ background: "#0F2D1E", color: "white", padding: "10px 14px", borderRadius: 12, fontWeight: 800, fontSize: 12, textDecoration: "none" }}>⬇ CSV</a>
      </div>
    </div>

    {msg && <div style={{ background: msg.startsWith("✅") ? "#E8F5E9" : "#FFF3E0", border: `1px solid ${msg.startsWith("✅") ? "#A5D6A7" : "#FFCC80"}`, padding: "8px 12px", borderRadius: 10, fontSize: 12, color: "#1B4332" }}>{msg}</div>}

    {/* Sub-tabs: Owner clean high-contrast vs Admin minimal logs */}
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button onClick={() => setTab("owner")} style={{ padding: "9px 14px", borderRadius: 999, border: "1.5px solid #1B4332", background: tab === "owner" ? "#0F2D1E" : "white", color: tab === "owner" ? "white" : "#1B4332", fontWeight: 900, cursor: "pointer", fontSize: 12, boxShadow: tab === "owner" ? "0 4px 10px rgba(0,0,0,0.15)" : "none" }}>🏡 Farm Owner View</button>
      <button onClick={() => setTab("dev")} style={{ padding: "9px 14px", borderRadius: 999, border: "1px solid #B0BEC5", background: tab === "dev" ? "#37474F" : "white", color: tab === "dev" ? "white" : "#37474F", fontWeight: 800, cursor: "pointer", fontSize: 12 }}>⚙️ Admin / Dev View</button>
      <span style={{ fontSize: 11, color: "#8AA08A", marginLeft: 6 }}>Owner sees pay & field · Dev sees sync & audit</span>
    </div>

    {tab === "owner" ? <OwnerView summary={summary} monthly={monthly} leaderboard={leaderboard} attendance={attendance} calendar={calendar} weekStart={weekStart} month={month} farmId={farmId} /> : <DevView smsLog={smsLog} rates={rates} farmId={farmId} weekStart={weekStart} />}
  </div>;
}

function OwnerView({ summary, monthly, leaderboard, attendance, calendar, weekStart, month, farmId }: any) {
  // KPI values with fallbacks
  const wtdKg = summary?.weekToDate?.totalKg ?? 0;
  const wtdKes = summary?.weekToDate?.totalKes ?? 0;
  const wtdPickers = summary?.weekToDate?.pickerCount ?? 0;
  const activeDays = summary?.activeVsIdle?.activeDays ?? 0;
  const idleDays = summary?.activeVsIdle?.idleDays ?? 0;
  const totalDaysMonth = activeDays + idleDays;
  const avgDaily = summary?.avgDailyHarvest ?? 0;
  const teamAtt = summary?.teamAttendance ?? 0;

  // Monthly trend prep: last up to 8 months
  const months = (monthly as any[]).slice(-8);
  const maxKg = Math.max(...months.map((m: any) => Number(m.total_kg ?? 0)), 1);
  const maxPay = Math.max(...months.map((m: any) => Number(m.payroll_kes ?? 0)), 1);

  return <>
    {/* 4 summary cards — like agriculture dashboard header strips */}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px,1fr))", gap: 10 }}>
      {/* Week-to-Date Pay — hero dark gradient like screenshots */}
      <div style={{ background: "linear-gradient(135deg,#0F2D1E 0%,#1B4332 45%,#2D6A4F 100%)", color: "white", padding: 14, borderRadius: 16, position: "relative", overflow: "hidden", boxShadow: "0 6px 18px rgba(15,45,30,0.25)" }}>
        <div style={{ position: "absolute", right: -12, top: -12, width: 80, height: 80, background: "rgba(255,255,255,0.08)", borderRadius: "50%" }} />
        <div style={{ fontSize: 10, letterSpacing: 0.7, opacity: 0.85, textTransform: "uppercase", fontWeight: 800 }}>Week-to-Date Pay (Mon–Sat)</div>
        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6, display: "flex", gap: 8, alignItems: "baseline" }}>{wtdKg.toFixed(1)}<span style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>kg</span></div>
        <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.95, marginTop: 2 }}>KES {formatKES(wtdKes)} · {wtdPickers} pickers</div>
        <div style={{ fontSize: 10, opacity: 0.75, marginTop: 6, background: "rgba(255,255,255,0.14)", display: "inline-block", padding: "3px 7px", borderRadius: 999 }}>{summary?.weekToDate?.status ?? "open"} · rate per date applied · {weekStart}</div>
      </div>

      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 10, color: "#6B7D6B", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>Active vs Idle Days</div>
          <span style={{ background: "#E8F5E9", color: "#1B5E20", padding: "3px 7px", borderRadius: 999, fontSize: 10, fontWeight: 800 }}>{month}</span>
        </div>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#0F2D1E", marginTop: 6 }}>{activeDays}<span style={{ fontSize: 12, color: "#6B7D6B", fontWeight: 700 }}> active</span> <span style={{ color: "#B0BEC5" }}>/</span> {idleDays}<span style={{ fontSize: 12, color: "#9E9E9E", fontWeight: 600 }}> idle</span></div>
        <div style={{ marginTop: 8, height: 8, background: "#F1F3F1", borderRadius: 999, overflow: "hidden", display: "flex" }}>
          <div style={{ width: totalDaysMonth ? `${(activeDays / totalDaysMonth) * 100}%` : "0%", background: "#2E7D32" }} />
          <div style={{ flex: 1, background: "#E0E0E0" }} />
        </div>
        <div style={{ fontSize: 10, color: "#6B7D6B", marginTop: 6 }}>{activeDays} plucking days · {idleDays} NP (no plucking)</div>
      </div>

      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ fontSize: 10, color: "#6B7D6B", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>Avg Daily Harvest</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 900, color: "#0F2D1E" }}>{Number(avgDaily).toFixed(1)}</span><span style={{ fontSize: 12, fontWeight: 800, color: "#2D6A4F" }}>kg</span>
          <span style={{ marginLeft: "auto", background: avgDaily >= 20 ? "#E8F5E9" : "#FFF3E0", color: avgDaily >= 20 ? "#1B5E20" : "#E65100", padding: "3px 7px", borderRadius: 999, fontSize: 10, fontWeight: 800 }}>{avgDaily >= 20 ? "↗ Good" : avgDaily > 0 ? "→ Steady" : "—"}</span>
        </div>
        <div style={{ fontSize: 11, color: "#555", marginTop: 4 }}>Per active plucking day (Sat included in avg)</div>
        <div style={{ fontSize: 10, color: "#8AA08A", marginTop: 4 }}>Total {wtdKg.toFixed(1)}kg ÷ {activeDays || "—"} active days</div>
      </div>

      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ fontSize: 10, color: "#6B7D6B", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.6 }}>Team Attendance</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: `conic-gradient(#2E7D32 0 ${teamAtt}%, #E8F5E9 ${teamAtt}% 100%)`, display: "grid", placeItems: "center" }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "white", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 11, color: "#1B4332" }}>{teamAtt.toFixed(0)}%</div>
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 900, color: teamAtt >= 85 ? "#1B5E20" : teamAtt >= 70 ? "#5D4037" : "#6D4C41" }}>{teamAtt.toFixed(1)}%</div>
            <div style={{ fontSize: 10, color: "#6B7D6B", fontWeight: 700 }}>{teamAtt >= 85 ? "Excellent turnout" : teamAtt >= 70 ? "Good" : "Needs attention"} · present / scheduled</div>
          </div>
          <span style={{ marginLeft: "auto", fontSize: 10, background: teamAtt >= 80 ? "#E8F5E9" : "#FFF3E0", color: teamAtt >= 80 ? "#1B5E20" : "#BF360C", padding: "4px 8px", borderRadius: 999, fontWeight: 800 }}>{teamAtt >= 80 ? "● On track" : "● Watch"}</span>
        </div>
        <div style={{ fontSize: 10, color: "#8AA08A", marginTop: 8 }}>Strict: only hired→fired window counts (employment_periods)</div>
      </div>
    </div>

    {/* Row: Monthly Harvest & Wage Trend + Snapshot */}
    <div style={{ display: "grid", gridTemplateColumns: "1.35fr 0.75fr", gap: 10 }}>
      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 12, color: "#0F2D1E" }}>Monthly Harvest & Wage Trend — 12 months</div>
            <div style={{ fontSize: 10, color: "#6B7D6B" }}>Bar = kg harvest · Line = KES payroll · See flush vs slow months</div>
          </div>
          <span style={{ fontSize: 10, background: "#F1F8E1", color: "#33691E", padding: "4px 8px", borderRadius: 999, fontWeight: 800 }}>FY 2025–26</span>
        </div>

        {months.length === 0 ? <div style={{ marginTop: 12, padding: 14, background: "#FAFAF6", border: "1px dashed #C5D1C5", borderRadius: 12, fontSize: 12, color: "#6B7D6B", textAlign: "center" }}>No monthly data yet — tap <b>🌱 Add 10 random workers</b> above to preview the trend instantly.<br /><span style={{ fontSize: 11 }}>Or log via PWA: Supervisor · Date → kg → Done → Sync</span></div> :
          <div style={{ marginTop: 12, position: "relative" }}>
            {/* Combined bar + line chart */}
            <svg viewBox="0 0 520 120" style={{ width: "100%", height: 130, display: "block" }} role="img" aria-label="monthly trend">
              {/* grid */}
              {[0, 1, 2, 3].map(i => <line key={i} x1={30} x2={510} y1={20 + i * 25} y2={20 + i * 25} stroke="#EEF2EE" strokeWidth={1} />)}
              {/* bars */}
              {months.map((m: any, i: number) => {
                const x = 36 + i * (440 / Math.max(months.length, 1));
                const w = Math.max(10, (440 / Math.max(months.length, 1)) - 10);
                const h = (Number(m.total_kg ?? 0) / maxKg) * 80;
                const y = 100 - h;
                const payH = (Number(m.payroll_kes ?? 0) / maxPay) * 80;
                return <g key={m.month}>
                  <rect x={x} y={y} width={w} height={h} rx={6} fill={i === months.length - 1 ? "#1B4332" : "#A5D6A7"} />
                  <circle cx={x + w / 2} cy={100 - payH} r={3} fill="#FF8F00" stroke="white" strokeWidth={1.5} />
                </g>;
              })}
              {/* line connecting payroll dots */}
              <polyline fill="none" stroke="#FF8F00" strokeWidth={2} strokeLinejoin="round" points={months.map((m: any, i: number) => {
                const x = 36 + i * (440 / Math.max(months.length, 1)) + Math.max(10, (440 / Math.max(months.length, 1)) - 10) / 2;
                const y = 100 - (Number(m.payroll_kes ?? 0) / maxPay) * 80;
                return `${x},${y}`;
              }).join(" ")} />
            </svg>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              {months.map((m: any) => (
                <div key={m.month} style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#1B4332" }}>{m.month.slice(5)}</div>
                  <div style={{ fontSize: 10, color: "#2E7D32", fontWeight: 700 }}>{Number(m.total_kg ?? 0).toFixed(0)}kg</div>
                  <div style={{ fontSize: 9, color: "#8D6E63" }}>KES {formatKES(Number(m.payroll_kes ?? 0))}</div>
                  <div style={{ fontSize: 9, color: "#9E9E9E" }}>{m.active_workers ?? 0}★</div>
                </div>
              ))}
            </div>
          </div>
        }
        <div style={{ display: "flex", gap: 10, marginTop: 10, fontSize: 10, color: "#6B7D6B", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span style={{ width: 10, height: 10, background: "#A5D6A7", borderRadius: 3, display: "inline-block" }} />kg (green bar)</span>
          <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span style={{ width: 10, height: 10, background: "#FF8F00", borderRadius: "50%", display: "inline-block" }} />KES payroll (orange line)</span>
          <span>· Last {months.length} months with data</span>
        </div>
      </div>

      {/* Snapshot side card like SlideTeam Structure of Crops */}
      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontWeight: 900, fontSize: 12, color: "#0F2D1E" }}>Structure of Work — This Week</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div style={{ background: "#F1F8E1", borderRadius: 12, padding: 10, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#33691E", fontWeight: 800, textTransform: "uppercase" }}>Mon–Fri Avg</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#1B4332" }}>{(leaderboard[0]?.avgKgPerDay ?? 0).toFixed(1)} kg/d</div>
            <div style={{ fontSize: 10, color: "#6B7D6B" }}>Top picker avg (fair)</div>
          </div>
          <div style={{ background: "#E8F5E9", borderRadius: 12, padding: 10, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#1B5E20", fontWeight: 800, textTransform: "uppercase" }}>Sat Share</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#0F2D1E" }}>{summary?.activeVsIdle ? `${Math.round((1 / Math.max(summary.activeVsIdle.activeDays, 1)) * 100)}%` : "—"}</div>
            <div style={{ fontSize: 10, color: "#6B7D6B" }}>Saturday is half-day</div>
          </div>
          <div style={{ background: "#FFF8E1", borderRadius: 12, padding: 10, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#E65100", fontWeight: 800, textTransform: "uppercase" }}>Best Month</div>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#3E2723" }}>{months.length ? months.slice().sort((a: any, b: any) => b.total_kg - a.total_kg)[0]?.month ?? "—" : "—"}</div>
            <div style={{ fontSize: 10, color: "#6B7D6B" }}>By total kg</div>
          </div>
          <div style={{ background: "#EAF2FF", borderRadius: 12, padding: 10, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#0D47A1", fontWeight: 800, textTransform: "uppercase" }}>Dec Bonus Hint</div>
            <div style={{ fontSize: 12, fontWeight: 900, color: "#0D47A1" }}>{leaderboard.length ? leaderboard[0]?.name?.split(" ")[0] ?? "—" : "Add data"}</div>
            <div style={{ fontSize: 10, color: "#6B7D6B" }}>Top by Mon–Fri avg</div>
          </div>
        </div>
        <div style={{ background: "#FAFAF6", border: "1px solid #EEE", borderRadius: 12, padding: 10, fontSize: 11, color: "#4A6350", lineHeight: 1.5 }}>
          <b style={{ color: "#1B4332" }}>What this tells owner:</b> See which months are flush, who is consistently top (Mon–Fri fair), who skips Saturdays, and how attendance drives pay. No red — just soft badges.
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <a href={`/api/farms/${farmId}/payroll/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ flex: 1, background: "#0F2D1E", color: "white", padding: "8px 10px", borderRadius: 10, fontSize: 11, fontWeight: 800, textDecoration: "none", textAlign: "center" }}>Payroll sheet</a>
          <a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ flex: 1, background: "white", border: "1.5px solid #1B4332", color: "#1B4332", padding: "8px 10px", borderRadius: 10, fontSize: 11, fontWeight: 800, textDecoration: "none", textAlign: "center" }}>Weekly register</a>
        </div>
      </div>
    </div>

    {/* Two-column: Leaderboard + Attendance */}
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div><div style={{ fontWeight: 900, fontSize: 12, color: "#0F2D1E" }}>Top Pluckers — Mon–Fri avg kg/day</div><div style={{ fontSize: 10, color: "#6B7D6B" }}>Fair score: Saturday half-day excluded from avg — prevents Sat bias</div></div>
          <span style={{ fontSize: 10, background: "#E8F5E9", color: "#1B5E20", padding: "4px 8px", borderRadius: 999, fontWeight: 800 }}>Week {weekStart}</span>
        </div>
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          {leaderboard.length === 0 ? <div style={{ background: "#FAFAF6", border: "1px dashed #C5D1C5", borderRadius: 12, padding: 12, fontSize: 12, color: "#6B7D6B", textAlign: "center" }}>No leaderboard yet — add a Mon–Fri week via PWA or <b>Seed 10</b> above. Shows rank, avg kg/day, total kg.</div> :
            leaderboard.slice(0, 8).map((r: any, i: number) => {
              const max = Math.max(...leaderboard.map((x: any) => x.avgKgPerDay), 1);
              const pct = (r.avgKgPerDay / max) * 100;
              const initials = (r.name ?? "?").split(" ").map((s: string) => s[0]).join("").slice(0, 2).toUpperCase();
              return <div key={r.worker_id} style={{ display: "flex", alignItems: "center", gap: 10, background: i === 0 ? "#F1F8E1" : "white", border: i === 0 ? "1px solid #C5E1A5" : "1px solid #EEF2EE", padding: "8px 10px", borderRadius: 12 }}>
                <span style={{ width: 22, height: 22, borderRadius: "50%", background: i === 0 ? "#2E7D32" : i === 1 ? "#6B7D6B" : "#B0BEC5", color: "white", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 10 }}>#{i + 1}</span>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: i === 0 ? "#1B4332" : "#E8F5E9", color: i === 0 ? "white" : "#1B4332", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 10, border: "1px solid #C8E6C9" }}>{initials}</div>
                <span style={{ flex: "0 0 96px", fontSize: 12, fontWeight: 800, color: "#0F2D1E", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</span>
                <div style={{ flex: 1, background: "#F1F3F1", height: 10, borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, background: i === 0 ? "#2E7D32" : i === 1 ? "#43A047" : "#81C784", height: "100%", borderRadius: 999 }} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#1B4332", minWidth: 96, textAlign: "right" }}>{r.avgKgPerDay?.toFixed(1)} kg/d · {r.totalKg?.toFixed(1)}kg</span>
              </div>;
            })}
        </div>
        <div style={{ fontSize: 10, color: "#8AA08A", marginTop: 8 }}>Sat kept separate so half-day doesn’t punish / reward unfairly.</div>
      </div>

      <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", overflow: "auto" }}>
        <div style={{ fontWeight: 900, fontSize: 12, color: "#0F2D1E" }}>Attendance & Reliability — this week</div>
        <div style={{ fontSize: 10, color: "#6B7D6B" }}>Strict: only when hired/rehired → fired window counts (employment_periods)</div>
        <table style={{ width: "100%", marginTop: 10, fontSize: 12, borderCollapse: "collapse" }}>
          <thead><tr style={{ textAlign: "left", color: "#6B7D6B", fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 }}><th style={{ padding: "6px 4px" }}>Plucker</th><th>Present</th><th>Absent</th><th>%</th><th>Kg</th></tr></thead>
          <tbody>
            {(attendance as any[]).slice(0, 10).map((a: any) => (
              <tr key={a.worker_id} style={{ borderTop: "1px solid #F0F2F0" }}>
                <td style={{ padding: "7px 4px", fontWeight: 800, color: "#0F2D1E" }}>{a.name}</td>
                <td><span style={{ background: "#E8F5E9", color: "#1B5E20", padding: "2px 7px", borderRadius: 999, fontWeight: 800, fontSize: 11 }}>{a.present}</span></td>
                <td><span style={{ background: (a.scheduled - a.present) > 0 ? "#FFF3E0" : "#F5F5F5", color: "#5D4037", padding: "2px 7px", borderRadius: 999, fontWeight: 700, fontSize: 11 }}>{(a.scheduled - a.present)}</span></td>
                <td><span style={{ background: (a.attendancePct ?? 0) >= 80 ? "#E8F5E9" : (a.attendancePct ?? 0) >= 60 ? "#FFF8E1" : "#F5F5F5", color: (a.attendancePct ?? 0) >= 80 ? "#1B5E20" : "#6D4C41", padding: "2px 7px", borderRadius: 999, fontWeight: 900, fontSize: 11 }}>{a.attendancePct ?? "—"}%</span></td>
                <td style={{ fontWeight: 700 }}>{a.totalKg?.toFixed(1)}kg</td>
              </tr>
            ))}
            {attendance.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "#8AA08A", padding: 12, fontSize: 11 }}>No attendance yet — seed demo to preview reliability table.</td></tr>}
          </tbody>
        </table>
        <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", fontSize: 10 }}>
          <span style={{ background: "#E8F5E9", color: "#1B5E20", padding: "3px 7px", borderRadius: 999, fontWeight: 700 }}>● ≥80% reliable</span>
          <span style={{ background: "#FFF8E1", color: "#E65100", padding: "3px 7px", borderRadius: 999, fontWeight: 700 }}>● 60–79% watch</span>
          <span style={{ background: "#F5F5F5", color: "#6B7D6B", padding: "3px 7px", borderRadius: 999, fontWeight: 700 }}>● check</span>
        </div>
      </div>
    </div>

    {/* Calendar heatmap like resource consumption dashboards */}
    <div style={{ background: "white", padding: 14, borderRadius: 16, border: "1px solid #E3E9E3", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div><div style={{ fontWeight: 900, fontSize: 12, color: "#0F2D1E" }}>Monthly Plucking Calendar — {month}</div><div style={{ fontSize: 10, color: "#6B7D6B" }}>High harvest dark green · Low light · NP grey · Sunday off white — see season pattern at a glance</div></div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 10, color: "#6B7D6B" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, background: "#2E7D32", borderRadius: 3, display: "inline-block" }} />High</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, background: "#A5D6A7", borderRadius: 3, display: "inline-block" }} />Mid</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, background: "#FFF9C4", borderRadius: 3, display: "inline-block" }} />Low</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span style={{ width: 10, height: 10, background: "#F5F5F0", borderRadius: 3, border: "1px solid #DDD", display: "inline-block" }} />NP</span>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginTop: 10 }}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <div key={d} style={{ fontSize: 10, fontWeight: 800, color: "#6B7D6B", textAlign: "center", textTransform: "uppercase" }}>{d}</div>)}
        {calendar.map((c: any) => {
          const dt = new Date(c.date + "T12:00:00+03:00");
          const isSun = dt.getDay() === 0;
          let bg = "#E8F5E9", color = "#1B4332", border = "1px solid #E0E8E0";
          if (!c.isPlucking) { bg = "#F5F5F0"; color = "#9E9E9E"; }
          else if (c.totalKg >= 30) { bg = "#1B4332"; color = "white"; border = "1px solid #0F2D1E"; }
          else if (c.totalKg >= 15) { bg = "#2E7D32"; color = "white"; }
          else if (c.totalKg > 0) { bg = "#FFF9C4"; color = "#5D4037"; }
          if (isSun) { bg = "#FFFFFF"; color = "#BDBDBD"; border = "1px dashed #E0E0E0"; }
          return <div key={c.date} style={{ background: bg, color, padding: "7px 4px", borderRadius: 10, textAlign: "center", minHeight: 46, border, boxShadow: isSun ? "none" : "0 1px 3px rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: 11, fontWeight: 900 }}>{c.date.slice(8)}</div>
            <div style={{ fontSize: 9, fontWeight: 700 }}>{isSun ? "Sun" : c.isPlucking ? `${c.totalKg.toFixed(1)}kg` : "NP"}</div>
            <div style={{ fontSize: 8, opacity: 0.85 }}>{c.pickerCount ? `${c.pickerCount} pickers` : ""}</div>
          </div>;
        })}
      </div>
    </div>

    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background: "#1B4332", color: "white", padding: "10px 14px", borderRadius: 12, textDecoration: "none", fontWeight: 900, fontSize: 12, boxShadow: "0 4px 10px rgba(27,67,50,0.2)" }}>📄 Open Weekly Register (cyber, large landscape)</a>
      <a href={`/api/farms/${farmId}/register/${weekStart}?format=csv`} style={{ background: "white", border: "1.5px solid #1B4332", color: "#1B4332", padding: "10px 14px", borderRadius: 12, textDecoration: "none", fontWeight: 900, fontSize: 12 }}>⬇ Register CSV</a>
      <span style={{ fontSize: 11, color: "#6B7D6B", alignSelf: "center", marginLeft: 4 }}>Prints Mon–Sat daily kg, weekly total & pay — auto from kg you entered. Grandpa’s paper, now auto.</span>
    </div>
  </>;
}

function DevView({ smsLog, rates, farmId, weekStart }: any) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid #E3E9E3" }}>
      <div style={{ fontWeight: 900, fontSize: 12, color: "#37474F" }}>Sync & SMS Log — subtle badges (no red)</div>
      <div style={{ fontSize: 11, color: "#6B7D6B" }}>Gap = server received − device sent · status: <span style={{ background: "#E8F5E9", padding: "1px 6px", borderRadius: 999, border: "1px solid #C8E6C9" }}>sent</span> <span style={{ background: "#FFF3E0", padding: "1px 6px", borderRadius: 999, border: "1px solid #FFE0B2" }}>queued</span> <span style={{ background: "#FFEBEE", padding: "1px 6px", borderRadius: 999, border: "1px solid #EF9A9A", color: "#6D4C41" }}>failed</span> — never loud alarms</div>
      <table style={{ width: "100%", marginTop: 10, fontSize: 12, borderCollapse: "collapse" }}><thead><tr style={{ color: "#6B7D6B", textAlign: "left", fontSize: 10, textTransform: "uppercase" }}><th style={{ padding: "6px 0" }}>Time</th><th>Type</th><th>To</th><th>Status</th></tr></thead><tbody>
        {(smsLog as any[]).slice(0, 10).map((m: any, i: number) => <tr key={i} style={{ borderTop: "1px solid #F0F2F0" }}><td style={{ fontSize: 11, padding: "6px 0" }}>{new Date(m.created_at).toLocaleString()}</td><td>{m.type}</td><td style={{ fontSize: 11 }}>{(m.to_phone ?? "").slice(0, 10)}…</td><td><span style={{ background: m.status === "sent" || m.status === "delivered" ? "#E8F5E9" : m.status === "failed" ? "#FFEBEE" : "#FFF3E0", padding: "2px 7px", borderRadius: 999, fontSize: 11, border: "1px solid #E0E0E0", fontWeight: 700 }}>{m.status}</span></td></tr>)}
        {smsLog.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", color: "#888", padding: 10, fontSize: 11 }}>No SMS yet — run PWA Done → Sync to generate daily owner SMS (Tea 09 Dec header + per-picker lines).</td></tr>}
      </tbody></table>
    </div>

    <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid #E3E9E3" }}>
      <div style={{ fontWeight: 900, fontSize: 12, color: "#37474F" }}>Rate Change History</div>
      <div style={{ fontSize: 11, color: "#6B7D6B" }}>Effective date · applied per-business-date in payroll (not flat week)</div>
      <table style={{ width: "100%", marginTop: 8, fontSize: 12, borderCollapse: "collapse" }}><thead><tr style={{ color: "#6B7D6B", textAlign: "left", fontSize: 10, textTransform: "uppercase" }}><th>Effective</th><th>Rate KES/kg</th></tr></thead><tbody>
        {(rates as any[]).map((r: any) => <tr key={r.effective_from} style={{ borderTop: "1px solid #EEE" }}><td style={{ padding: "6px 0" }}>{r.effective_from}</td><td style={{ fontWeight: 800 }}>{(r.rate_cents_per_kg / 100).toFixed(2)}</td></tr>)}
        {rates.length === 0 && <tr><td colSpan={2} style={{ textAlign: "center", color: "#888", padding: 8, fontSize: 11 }}>No rates</td></tr>}
      </tbody></table>
    </div>

    <div style={{ background: "#FAFAFA", border: "1px solid #E3E9E3", padding: 14, borderRadius: 14 }}>
      <div style={{ fontWeight: 900, fontSize: 12, color: "#37474F" }}>Subtle Audit Notes — badges in payroll, not red</div>
      <ul style={{ fontSize: 11, color: "#546E7A", margin: "8px 0 0 16px", lineHeight: 1.7 }}>
        <li>Present with <code>0 kg</code> — likely missed entry → subtle <span style={{ background: "#FFF3E0", padding: "1px 6px", borderRadius: 999 }}>check</span> in payroll line</li>
        <li>Saturday weight &gt; weekday avg +30% — half-day vs full-day verify → <span style={{ background: "#E8F5E9", padding: "1px 6px", borderRadius: 999 }}>verify</span></li>
        <li>Unlogged Mon–Sat without <code>no_plucking_day</code> — add reason so owner SMS total correct</li>
      </ul>
      <div style={{ fontSize: 11, color: "#888", marginTop: 6 }}>Conflicts tab shows explicit <code>conflict_flag</code> for same-worker same-day duplicates (Decision 20).</div>
    </div>

    <div style={{ background: "white", padding: 14, borderRadius: 14, border: "1px solid #E3E9E3" }}>
      <div style={{ fontWeight: 800, fontSize: 12, color: "#37474F" }}>Worker Churn & Rehire (from employment_periods)</div>
      <div style={{ fontSize: 11, color: "#6B7D6B" }}>Computed via workers + employment_periods active windows — tenure, turnover, before/after kg delta</div>
      <div style={{ fontSize: 11, color: "#888", marginTop: 6 }}>Tip: Fire then rehire a worker in Workers tab → this table updates.</div>
      <div style={{ marginTop: 8, fontSize: 11 }}><a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ color: "#1B4332", fontWeight: 800 }}>Open register</a> · <a href={`/api/farms/${farmId}/payroll/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ color: "#1B4332", fontWeight: 800 }}>Open payroll printable</a></div>
    </div>
  </div>;
}
