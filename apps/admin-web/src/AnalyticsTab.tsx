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
  const [month, setMonth] = useState(ymdInNairobi(new Date()).slice(0,7));

  async function load() {
    if (!farmId) return;
    try {
      const [s, m, lb, at, cal, sms, ra] = await Promise.all([
        fetch(`/api/farms/${farmId}/analytics/summary?weekStart=${weekStart}`).then(r=>r.json()).catch(()=>null),
        api.monthly(farmId).catch(()=>({monthly:[]})),
        fetch(`/api/farms/${farmId}/analytics/leaderboard?weekStart=${weekStart}`).then(r=>r.json()).catch(()=>({leaderboard:[]})),
        fetch(`/api/farms/${farmId}/analytics/attendance?weekStart=${weekStart}`).then(r=>r.json()).catch(()=>({attendance:[]})),
        fetch(`/api/farms/${farmId}/analytics/calendar?month=${month}`).then(r=>r.json()).catch(()=>({days:[]})),
        api.smsLog(farmId).catch(()=>({messages:[]})),
        api.rates(farmId).catch(()=>({rates:[]})),
      ]);
      setSummary(s); setMonthly((m as any).monthly ?? []); setLeaderboard((lb as any).leaderboard ?? []); setAttendance((at as any).attendance ?? []); setCalendar((cal as any).days ?? []); setSmsLog((sms as any).messages ?? []); setRates((ra as any).rates ?? []);
    } catch(e:any){ setMsg(String(e.message ?? e)); }
  }
  useEffect(()=>{ load(); }, [farmId, weekStart, month]);

  return <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
    {/* Week picker */}
    <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", background:"white", padding:"10px 14px", borderRadius:12, border:"1px solid #E3E9E3" }}>
      <span style={{ fontSize:12, fontWeight:700, color:"#1B4332" }}>Analytics for:</span>
      <label style={{ fontSize:12 }}>Week Mon <input type="date" value={weekStart} onChange={e=>setWeekStart(e.target.value)} style={{ marginLeft:6 }} /></label>
      <label style={{ fontSize:12 }}>Month <input type="month" value={month} onChange={e=>setMonth(e.target.value)} style={{ marginLeft:6 }} /></label>
      <button onClick={load} style={{ background:"#1B4332", color:"white", border:0, padding:"6px 12px", borderRadius:8, fontSize:12, cursor:"pointer" }}>Refresh</button>
      <span style={{ fontSize:11, color:"#6B7D6B" }}>Clean view — no red alarms, just status</span>
    </div>
    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
      <button onClick={async()=>{ if(!confirm(`Seed ${farmId} with 10 demo workers + Mon-Sat kg for week ${weekStart}? This is for demo reports PDF only.`)) return; const r=await fetch(`/api/farms/${farmId}/seed-demo`,{method:"POST", headers:{"Content-Type":"application/json", Authorization:`Bearer ${localStorage.getItem("admin_token")}`}, body:JSON.stringify({weekStart})}); const d=await r.json(); alert(`Seeded ${d.createdWorkers} workers, ${d.events} events for ${d.weekStart}→${d.weekEnd}. Reloading analytics...`); load(); }} style={{ background:"#E8F5E9", border:"1px solid #A5D6A7", color:"#1B4332", padding:"6px 12px", borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer" }}>🌱 Seed 10 workers + 1-week demo</button>
      <a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background:"#1B4332", color:"white", padding:"6px 12px", borderRadius:8, fontSize:12, fontWeight:700, textDecoration:"none" }}>📄 Weekly PDF</a>
    </div>
    {msg && <div style={{ background:"#FFF3E0", padding:"8px 12px", borderRadius:8, fontSize:12 }}>{msg}</div>}

    {/* Sub-tabs */}
    <div style={{ display:"flex", gap:8 }}>
      <button onClick={()=>setTab("owner")} style={{ padding:"8px 14px", borderRadius:999, border:"1px solid #2D6A4F", background: tab==="owner" ? "#1B4332" : "white", color: tab==="owner" ? "white" : "#1B4332", fontWeight:700, cursor:"pointer" }}>Farm Owner View</button>
      <button onClick={()=>setTab("dev")} style={{ padding:"8px 14px", borderRadius:999, border:"1px solid #B0BEC5", background: tab==="dev" ? "#37474F" : "white", color: tab==="dev" ? "white" : "#37474F", fontWeight:700, cursor:"pointer" }}>Admin / Dev View</button>
    </div>

    {tab==="owner" ? <OwnerView summary={summary} monthly={monthly} leaderboard={leaderboard} attendance={attendance} calendar={calendar} weekStart={weekStart} month={month} farmId={farmId} /> : <DevView smsLog={smsLog} rates={rates} farmId={farmId} weekStart={weekStart} />}
  </div>;
}

function OwnerView({ summary, monthly, leaderboard, attendance, calendar, weekStart, month, farmId }: any) {
  return <>
    {/* 4 Summary Cards */}
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(160px,1fr))", gap:12 }}>
      <div style={{ background:"linear-gradient(135deg,#1B4332,#2D6A4F)", color:"white", padding:14, borderRadius:14 }}>
        <div style={{ fontSize:11, opacity:0.85, letterSpacing:0.5, textTransform:"uppercase" }}>Week-to-Date Pay (Mon–Sat)</div>
        <div style={{ fontSize:20, fontWeight:900, marginTop:6 }}>{summary ? `${summary.weekToDate?.totalKg?.toFixed?.(1) ?? "0.0"} kg` : "—"}</div>
        <div style={{ fontSize:13, opacity:0.92 }}>{summary ? `KES ${summary.weekToDate?.totalKes ?? 0} · ${summary.weekToDate?.pickerCount ?? 0} pickers` : ""}</div>
        <div style={{ fontSize:11, opacity:0.7, marginTop:4 }}>{summary?.weekToDate?.status ?? ""} · rate per date applied</div>
      </div>
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontSize:11, color:"#6B7D6B", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>Active vs Idle Days (This Month)</div>
        <div style={{ fontSize:22, fontWeight:900, color:"#1B4332", marginTop:6 }}>{summary ? `${summary.activeVsIdle?.activeDays ?? 0} / ${summary.activeVsIdle?.idleDays ?? 0}` : "—"}</div>
        <div style={{ fontSize:12, color:"#555" }}>Plucking vs No-plucking</div>
      </div>
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontSize:11, color:"#6B7D6B", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>Avg Daily Harvest</div>
        <div style={{ fontSize:22, fontWeight:900, color:"#1B4332", marginTop:6 }}>{summary?.avgDailyHarvest ?? "—"} kg</div>
        <div style={{ fontSize:12, color:"#555" }}>Per active plucking day</div>
      </div>
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontSize:11, color:"#6B7D6B", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5 }}>Team Attendance</div>
        <div style={{ fontSize:22, fontWeight:900, color:"#2E7D32", marginTop:6 }}>{summary?.teamAttendance ?? "—"}%</div>
        <div style={{ fontSize:12, color:"#555" }}>Present / scheduled on plucking days</div>
      </div>
    </div>

    {/* Visuals */}
    <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:12 }}>
      {/* Monthly Harvest & Wage Trend */}
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontWeight:800, fontSize:13, color:"#1B4332" }}>Monthly Harvest & Wage Trend — 12 months</div>
        <div style={{ fontSize:11, color:"#6B7D6B", marginTop:2 }}>Bar = kg, Line = KES · flush vs slow months</div>
        <div style={{ display:"flex", gap:8, marginTop:10, alignItems:"end", minHeight:100 }}>
          {monthly.length ===0 ? <span style={{ fontSize:12, color:"#888" }}>No monthly data yet — add a week of kg via PWA → Done → Sync</span> :
            monthly.slice(-8).map((m:any)=> {
              const maxKg = Math.max(...monthly.map((x:any)=> x.total_kg ?? 0), 1);
              const h = Math.round((m.total_kg / maxKg)*80)+10;
              return <div key={m.month} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                <div style={{ width:"100%", background:"#A5D6A7", height: h, borderRadius:"6px 6px 0 0" }} title={`${m.total_kg}kg`} />
                <div style={{ fontSize:10, color:"#555" }}>{m.month.slice(5)}</div>
                <div style={{ fontSize:10, fontWeight:700 }}>{m.total_kg?.toFixed(0)}kg</div>
                <div style={{ fontSize:9, color:"#6B7D6B" }}>KES {m.payroll_kes ?? 0}</div>
              </div>;
            })}
        </div>
      </div>

      {/* Leaderboard Mon-Fri */}
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontWeight:800, fontSize:13, color:"#1B4332" }}>Top Pluckers — Mon–Fri avg kg/day (Saturday separate)</div>
        <div style={{ fontSize:11, color:"#6B7D6B" }}>Fair: Saturday half-day not counted in avg</div>
        <div style={{ marginTop:10, display:"flex", flexDirection:"column", gap:8 }}>
          {leaderboard.length===0 ? <span style={{ fontSize:12, color:"#888" }}>No leaderboard yet — run a Mon–Fri week</span> :
            leaderboard.map((r:any, i:number)=> {
              const max = Math.max(...leaderboard.map((x:any)=> x.avgKgPerDay), 1);
              const w = (r.avgKgPerDay / max)*100;
              return <div key={r.worker_id} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ width:18, fontWeight:800, fontSize:12, color:"#1B4332" }}>#{i+1}</span>
                <span style={{ flex:"0 0 110px", fontSize:12, fontWeight:600 }}>{r.name}</span>
                <div style={{ flex:1, background:"#E8F5E9", height:14, borderRadius:999, overflow:"hidden" }}>
                  <div style={{ width:`${w}%`, background: i===0 ? "#2E7D32" : "#81C784", height:"100%" }} />
                </div>
                <span style={{ fontSize:12, fontWeight:700, minWidth:60, textAlign:"right" }}>{r.avgKgPerDay?.toFixed(1)} kg/d · {r.totalKg?.toFixed(1)}kg</span>
              </div>;
            })}
        </div>
      </div>

      {/* Attendance Table */}
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3", overflow:"auto" }}>
        <div style={{ fontWeight:800, fontSize:13, color:"#1B4332" }}>Attendance & Reliability — this week</div>
        <div style={{ fontSize:11, color:"#6B7D6B" }}>Strict: only when hired/rehired → fired window counts</div>
        <table style={{ width:"100%", marginTop:10, fontSize:12 }}><thead><tr style={{ textAlign:"left", color:"#6B7D6B" }}><th>Plucker</th><th>Present</th><th>Absent</th><th>%</th><th>Total kg</th></tr></thead><tbody>
          {(attendance as any[]).map((a:any)=> <tr key={a.worker_id} style={{ borderTop:"1px solid #EEE" }}><td style={{ padding:"6px 0", fontWeight:600 }}>{a.name}</td><td>{a.present}</td><td>{(a.scheduled - a.present)}</td><td><span style={{ background: (a.attendancePct??0) >=80 ? "#E8F5E9" : "#FFF3E0", padding:"2px 6px", borderRadius:999, fontWeight:700 }}>{a.attendancePct ?? "—"}%</span></td><td>{a.totalKg?.toFixed(1)}kg</td></tr>)}
          {attendance.length===0 && <tr><td colSpan={5} style={{ textAlign:"center", color:"#888", padding:8 }}>No attendance yet</td></tr>}
        </tbody></table>
      </div>

      {/* Calendar */}
      <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
        <div style={{ fontWeight:800, fontSize:13, color:"#1B4332" }}>Monthly Plucking Calendar — {month}</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:6, marginTop:10 }}>
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=> <div key={d} style={{ fontSize:10, fontWeight:700, color:"#6B7D6B", textAlign:"center" }}>{d}</div>)}
          {calendar.map((c:any)=> {
            const date = new Date(c.date+"T12:00:00+03:00");
            const isSun = date.getDay()===0;
            let bg="#E8F5E9", color="#1B4332";
            if (!c.isPlucking) { bg="#F5F5F0"; color="#9E9E9E"; }
            else if (c.totalKg >= 30) { bg="#2E7D32"; color="white"; }
            else if (c.totalKg >= 15) { bg="#A5D6A7"; color="#1B4332"; }
            else if (c.totalKg > 0) { bg="#FFF9C4"; color="#5D4037"; }
            if (isSun) { bg="#FFF"; color="#BDBDBD"; }
            return <div key={c.date} style={{ background:bg, color, padding:"6px 4px", borderRadius:8, textAlign:"center", minHeight:44, border:"1px solid #E8E8E0" }}>
              <div style={{ fontSize:11, fontWeight:800 }}>{c.date.slice(8)}</div>
              <div style={{ fontSize:9 }}>{isSun ? "Sun" : c.isPlucking ? `${c.totalKg.toFixed(1)}kg` : "NP"}</div>
              <div style={{ fontSize:8, opacity:0.8 }}>{c.pickerCount ? `${c.pickerCount} pickers` : ""}</div>
            </div>;
          })}
        </div>
        <div style={{ fontSize:10, color:"#6B7D6B", marginTop:8 }}>High Harvest (dark green) · Low (light) · No-Plucking (grey) · Sunday off</div>
      </div>
    </div>

    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
      <a href={`/api/farms/${farmId}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background:"#1B4332", color:"white", padding:"8px 14px", borderRadius:8, textDecoration:"none", fontWeight:700, fontSize:12 }}>Open Weekly Register PDF (cyber, large)</a>
      <a href={`/api/farms/${farmId}/register/${weekStart}?format=csv`} style={{ background:"white", border:"1px solid #2D6A4F", color:"#1B4332", padding:"8px 14px", borderRadius:8, textDecoration:"none", fontWeight:700, fontSize:12 }}>Download CSV</a>
    </div>
  </>;
}

function DevView({ smsLog, rates, farmId, weekStart }: any) {
  return <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
    <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
      <div style={{ fontWeight:800, fontSize:13, color:"#37474F" }}>Sync & SMS Log — subtle</div>
      <div style={{ fontSize:11, color:"#6B7D6B" }}>Gap = server received − client recorded · status badges, not red alarms</div>
      <table style={{ width:"100%", marginTop:10, fontSize:12 }}><thead><tr style={{ color:"#6B7D6B", textAlign:"left" }}><th>Time</th><th>Type</th><th>To</th><th>Status</th></tr></thead><tbody>
        {(smsLog as any[]).slice(0,10).map((m:any,i:number)=> <tr key={i} style={{ borderTop:"1px solid #EEE" }}><td style={{ fontSize:11 }}>{new Date(m.created_at).toLocaleString()}</td><td>{m.type}</td><td style={{ fontSize:11 }}>{m.to_phone?.slice(0,8)}…</td><td><span style={{ background: m.status==="sent"||m.status==="delivered" ? "#E8F5E9" : m.status==="failed" ? "#FFEBEE" : "#FFF3E0", padding:"2px 6px", borderRadius:999, fontSize:11, border:"1px solid #E0E0E0" }}>{m.status}</span></td></tr>)}
        {smsLog.length===0 && <tr><td colSpan={4} style={{ textAlign:"center", color:"#888", padding:8 }}>No SMS yet</td></tr>}
      </tbody></table>
    </div>

    <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
      <div style={{ fontWeight:800, fontSize:13, color:"#37474F" }}>Rate Change History</div>
      <table style={{ width:"100%", marginTop:8, fontSize:12 }}><thead><tr style={{ color:"#6B7D6B", textAlign:"left" }}><th>Effective</th><th>Rate KES/kg</th></tr></thead><tbody>
        {(rates as any[]).map((r:any)=> <tr key={r.effective_from} style={{ borderTop:"1px solid #EEE" }}><td>{r.effective_from}</td><td>{(r.rate_cents_per_kg/100).toFixed(2)}</td></tr>)}
        {rates.length===0 && <tr><td colSpan={2} style={{ textAlign:"center", color:"#888" }}>No rates</td></tr>}
      </tbody></table>
      <div style={{ fontSize:11, color:"#6B7D6B", marginTop:6 }}>Avg team kg/day before/after shown via weekly totals — no noisy flag</div>
    </div>

    <div style={{ background:"#FAFAFA", border:"1px solid #E3E9E3", padding:14, borderRadius:14 }}>
      <div style={{ fontWeight:800, fontSize:13, color:"#37474F" }}>Subtle Audit Notes</div>
      <ul style={{ fontSize:11, color:"#6B7D6B", margin:"8px 0 0 16px", lineHeight:1.6 }}>
        <li>Present with `0 kg` — likely missed entry, ask supervisor</li>
        <li>Saturday weight &gt; weekday avg +30% — verify half-day vs full</li>
        <li>Unlogged Mon–Sat with no `no_plucking_day` — add reason so owner SMS correct</li>
      </ul>
      <div style={{ fontSize:11, color:"#888", marginTop:6 }}>No red — just badges in payroll lines. See Conflicts tab for explicit `conflict_flag`.</div>
    </div>

    <div style={{ background:"white", padding:14, borderRadius:14, border:"1px solid #E3E9E3" }}>
      <div style={{ fontWeight:700, fontSize:12, color:"#37474F" }}>Churn & Rehire (from employment_periods)</div>
      <div style={{ fontSize:11, color:"#6B7D6B" }}>Computed via workers + employment_periods windows — shows tenure, turnover, before/after kg</div>
      <div style={{ fontSize:11, color:"#888", marginTop:6 }}>Run a rehire test: fire a worker, then rehire → this table will show delta.</div>
    </div>
  </div>;
}
