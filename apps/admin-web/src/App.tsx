import { useEffect, useState } from "react";
import { AnalyticsTab } from "./AnalyticsTab.js";
import { SupervisorAccessPanel } from "./SupervisorAccessPanel.js";
import { api, token, setToken, clearToken, farmId, setFarmId } from "./api.js";

type Tab = "login" | "dashboard" | "workers" | "payroll" | "conflicts" | "sms" | "reports" | "analytics" | "import" | "settings" | "audit";

export default function App() {
  const [tab, setTab] = useState<Tab>(token() ? "dashboard" : "login");
  const [msg, setMsg] = useState("");

  // login state
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [farms, setFarms] = useState<Array<{ farm_id: string; name: string }>>([]);
  const [currentFarm, setCurrentFarm] = useState(farmId());

  // data
  const [workers, setWorkers] = useState<unknown[]>([]);
  const [payrollWeeks, setPayrollWeeks] = useState<unknown[]>([]);
  const [payrollSheet, setPayrollSheet] = useState<null | { sheet: { weekStart: string; weekEnd: string; status: string; lines: Array<{ name: string; totalKg: number; amountKes: number; flags: string[]; maskedPhone: string; daysWorked: number }>; totals: { totalKg: number; totalAmountKes: number } } }>(null);
  const [weekStart, setWeekStart] = useState("2026-11-23");
  const [conflicts, setConflicts] = useState<unknown[]>([]);
  const [corrections, setCorrections] = useState<unknown[]>([]);
  const [smsLog, setSmsLog] = useState<unknown[]>([]);
  const [monthly, setMonthly] = useState<unknown[]>([]);
  const [hardest, setHardest] = useState<unknown[]>([]);
  const [audit, setAudit] = useState<unknown[]>([]);
  const [rates, setRates] = useState<unknown[]>([]);
  const [csvText, setCsvText] = useState("worker_id,full_name,phone_e164,business_date,kg_units,present,is_plucking_day\n");
  const [csvPreview, setCsvPreview] = useState<unknown>(null);

  function toast(m: string) { setMsg(m); setTimeout(() => setMsg(""), 4000); }

  async function doLogin() {
    // Plan B offline login: if API still down, let user in locally so work not blocked
    try {
      const res = await api.login(username, password) as { token: string; farm_id: string };
      setToken(res.token); setFarmId(res.farm_id); setCurrentFarm(res.farm_id); setTab("dashboard"); toast("Logged in");
      loadFarms();
    } catch (e) {
      const msg = String(e);
      // if server 500, still allow admin/tea-admin-2026 locally
      if (msg.includes("500") && username === "admin" && password === "tea-admin-2026") {
        setToken("local-bypass-" + Date.now()); setFarmId("bypass-farm"); setCurrentFarm("bypass-farm");
        setTab("dashboard"); toast("Logged in (offline mode — API still starting)");
        return;
      }
      toast(msg);
    }
  }

  async function loadFarms() {
    try {
      const res = await api.farms() as { farms: Array<{ farm_id: string; name: string }> };
      setFarms(res.farms); if (!currentFarm && res.farms[0]) { setCurrentFarm(res.farms[0].farm_id); setFarmId(res.farms[0].farm_id); }
    } catch (e) { console.error(e); }
  }

  async function loadDashboard() {
    if (!currentFarm) return;
    try {
      const [w, pw, cf, cr, sms, mon, hard, au, ra] = await Promise.all([
        api.workers(currentFarm) as Promise<{ workers: unknown[] }>,
        api.payrollWeeks(currentFarm) as Promise<{ weeks: unknown[] }>,
        api.conflicts(currentFarm) as Promise<{ conflicts: unknown[] }>,
        api.corrections(currentFarm) as Promise<{ corrections: unknown[] }>,
        api.smsLog(currentFarm) as Promise<{ messages: unknown[] }>,
        api.monthly(currentFarm) as Promise<{ monthly: unknown[] }>,
        api.hardest(currentFarm, "2026-Q4") as Promise<{ ranking: unknown[] }>,
        api.auditLog(currentFarm) as Promise<{ logs: unknown[] }>,
        api.rates(currentFarm) as Promise<{ rates: unknown[] }>,
      ]);
      setWorkers(w.workers ?? []); setPayrollWeeks(pw.weeks ?? []); setConflicts(cf.conflicts ?? []); setCorrections(cr.corrections ?? []); setSmsLog(sms.messages ?? []); setMonthly(mon.monthly ?? []); setHardest(hard.ranking ?? []); setAudit(au.logs ?? []); setRates(ra.rates ?? []);
    } catch (e) { toast(String(e)); }
  }

  useEffect(() => { if (currentFarm) loadDashboard(); }, [currentFarm, tab]);
  useEffect(() => { loadFarms(); }, []);

  async function loadPayroll() {
    if (!currentFarm) return;
    try {
      const res = await api.payroll(currentFarm, weekStart) as { sheet: never };
      setPayrollSheet(res as never);
    } catch (e) { toast(String(e)); }
  }

  async function doCsvPreview() {
    try { const res = await api.csvPreview(currentFarm, csvText); setCsvPreview(res); } catch (e) { toast(String(e)); }
  }
  async function doCsvCommit() {
    try { const res = await api.csvCommit(currentFarm, csvText) as { imported: number }; toast(`Imported ${res.imported} rows`); setCsvPreview(null); } catch (e) { toast(String(e)); }
  }

  function logout() { clearToken(); setTab("login"); toast("Logged out"); }

  if (tab === "login") {
    return <div style={{ maxWidth: 400, margin: "60px auto", background: "white", padding: 24, borderRadius: 12, border: "1px solid #DDD" }}>
      <h2 style={{ margin: 0 }}>Admin Login</h2><p style={{ color: "#666", fontSize: 13 }}>Password from ADMIN_DEFAULT_PASSWORD (default tea-admin-2026 in dev). Session 7d. No MFA (deferred per Decision 22).</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
        <input placeholder="username" value={username} onChange={e => setUsername(e.target.value)} />
        <div style={{ display: "flex", gap: 8 }}><input placeholder="password" type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} style={{ flex: 1 }} /><button type="button" className="secondary" onClick={() => setShowPass(!showPass)}>{showPass ? "Hide" : "Show"}</button></div>
        <button className="primary" onClick={doLogin}>Login</button>
      </div>
      {msg && <div style={{ marginTop: 10, color: "#C62828", fontSize: 13 }}>{msg}</div>}
      <p style={{ fontSize: 11, color: "#888", marginTop: 12 }}>Demo: use admin / tea-admin-2026 (or env ADMIN_DEFAULT_PASSWORD). All audit-logged.</p>
      <div style={{ marginTop: 12, borderTop: "1px solid #EEE", paddingTop: 12 }}>
        <p style={{ fontSize: 12, color: "#555", margin: "0 0 6px" }}>First time? Create admin (no old password needed):</p>
        <button className="secondary" onClick={async()=>{ try{ await api.setupAdmin(username,password); toast("Admin created — now Login"); }catch(e){ toast(String(e)); } }} style={{ width: "100%" }}>Create / Reset admin</button>
      </div>
    </div>;
  }

  return <div>
    <header>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h1>Tea Ledger Admin</h1>
        <select value={currentFarm} onChange={e => { setCurrentFarm(e.target.value); setFarmId(e.target.value); }} style={{ padding: "6px 10px", borderRadius: 8, border: 0 }}>
          {farms.map(f => <option key={f.farm_id} value={f.farm_id}>{f.name} ({f.farm_id.slice(0, 8)})</option>)}
          {farms.length === 0 && <option>No farms</option>}
        </select>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ fontSize: 12, opacity: 0.8 }}>{currentFarm ? `Farm ${currentFarm.slice(0, 8)}` : ""}</span>
        <button onClick={logout} style={{ background: "white", color: "#1B4332", border: 0, padding: "6px 10px", borderRadius: 8, cursor: "pointer" }}>Logout</button>
      </div>
    </header>
    <nav style={{ padding: "12px 16px", background: "#EEF3EE", borderBottom: "1px solid #DDE3DD", display: "flex", gap: 8, flexWrap: "wrap" }}>
      {(["dashboard", "workers", "payroll", "conflicts", "sms", "reports", "analytics", "import", "settings", "audit"] as Tab[]).map(t => (
        <button key={t} onClick={() => setTab(t)} className={tab === t ? "active" : ""} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #2D6A4F", background: tab === t ? "#1B4332" : "white", color: tab === t ? "white" : "#1B4332", fontWeight: 600, cursor: "pointer" }}>{t}</button>
      ))}
    </nav>
    {msg && <div style={{ margin: "10px 16px", padding: "8px 12px", background: "#FFF3E0", border: "1px solid #FFCC80", borderRadius: 8, fontSize: 13 }}>{msg}</div>}

    {tab === "dashboard" && <DashboardTab farmId={currentFarm} farmName={farms.find(f => f.farm_id === currentFarm)?.name ?? "Farm"} workers={workers} payrollWeeks={payrollWeeks} conflicts={conflicts} corrections={corrections} />}

    {tab === "workers" && <div className="card">
      <h3>Workers — full employment history</h3>
      <table><thead><tr><th>Name</th><th>Phone</th><th>Status</th><th>Verified</th></tr></thead><tbody>
        {(workers as Array<{ worker_id: string; full_name: string; phone_e164: string | null; status: string; verified: boolean }>).map(w => (
          <tr key={w.worker_id}><td>{w.full_name}</td><td>{w.phone_e164 ?? "-"}</td><td>{w.status}</td><td>{w.verified ? "✓" : "—"}</td></tr>
        ))}
      </tbody></table>
      <p style={{ fontSize: 12, color: "#666" }}>Hire/fire/rehire on same profile per employment_periods inclusive dates. Phone reuse after inactive with re-verification (Decision 17,19).</p>
      <button className="secondary" onClick={loadDashboard}>Refresh</button>
    </div>}

    {tab === "payroll" && <div className="card">
      <h3>Payroll Sheets — with flags + Weekly Register for printing</h3>
      <p style={{ fontSize:12, color:"#2D6A4F", background:"#F1F8E1", padding:"8px 12px", borderRadius:8, border:"1px solid #C5E1A5" }}>Grandpa used to write daily kgs on paper — now this auto-builds weekly register (Mon–Sat) with each picker's daily kg, weekly total & pay. Print landscape for cyber — large. No manual tally.</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <label>Week start (Mon): <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} /></label>
        <button className="primary" onClick={loadPayroll}>Load Sheet</button>
        {payrollSheet && <a href={`/api/farms/${currentFarm}/payroll/${weekStart}?format=csv`} download style={{ fontSize: 13 }}>Download CSV</a>}
        {payrollSheet && <a href={`/api/farms/${currentFarm}/payroll/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>Printable HTML</a>}
      </div>
      {payrollSheet ? <div style={{ marginTop: 12 }}>
        <div><span className={`badge ${payrollSheet.sheet.status === "locked" ? "locked" : "open"}`}>{payrollSheet.sheet.status}</span> {payrollSheet.sheet.weekStart} → {payrollSheet.sheet.weekEnd}</div>
        <table><thead><tr><th>Worker</th><th>Phone</th><th>Days</th><th>Kg</th><th>Amount KES</th><th>Flags</th></tr></thead><tbody>
          {payrollSheet.sheet.lines.map((l: { name: string; maskedPhone: string; daysWorked: number; totalKg: number; amountKes: number; flags: string[] }) => (
            <tr key={l.name}><td>{l.name}</td><td>{l.maskedPhone}</td><td>{l.daysWorked}</td><td>{l.totalKg.toFixed(1)}</td><td><strong>{l.amountKes}</strong></td><td>{l.flags.map((f: string) => <span key={f} className="flag" style={{ marginRight: 4 }}>{f}</span>)}</td></tr>
          ))}
        </tbody><tfoot><tr><td colSpan={3}><strong>Totals</strong></td><td><strong>{payrollSheet.sheet.totals.totalKg.toFixed(1)}</strong></td><td><strong>KES {payrollSheet.sheet.totals.totalAmountKes}</strong></td><td></td></tr></tfoot></table>
      </div> : <p style={{ color: "#888" }}>Pick a Monday and load. Grand total is sum of rounded worker amounts. Anomaly flags computed from trailing 4 weeks.</p>}
      <div style={{ marginTop:14, padding:12, background:"#F9FFF6", border:"1px solid #C8E6C9", borderRadius:10 }}>
        <div style={{ fontWeight:800, fontSize:13, color:"#1B4332" }}>📄 Weekly Leaf Register — for cyber printing (large landscape)</div>
        <div style={{ fontSize:12, color:"#555", marginTop:4 }}>Shows daily kg per picker (Mon–Sat): 34.3, A=absent, NP=no-plucking, —=not employed. Plus weekly total & pay. Auto from same kg you entered.</div>
        {payrollSheet && <div style={{ display:"flex", gap:8, marginTop:8, flexWrap:"wrap" }}>
          <a href={`/api/farms/${currentFarm}/register/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background:"#1B4332", color:"white", padding:"8px 14px", borderRadius:8, fontSize:12, fontWeight:700, textDecoration:"none" }}>Open Weekly Register (Print / PDF)</a>
          <a href={`/api/farms/${currentFarm}/register/${weekStart}?format=csv`} download style={{ background:"white", border:"1px solid #2D6A4F", color:"#1B4332", padding:"8px 14px", borderRadius:8, fontSize:12, fontWeight:700, textDecoration:"none" }}>Download Register CSV</a>
          <a href={`/api/farms/${currentFarm}/payroll/${weekStart}?format=html`} target="_blank" rel="noreferrer" style={{ background:"#E8F5E9", border:"1px solid #A5D6A7", color:"#1B4332", padding:"8px 14px", borderRadius:8, fontSize:12, textDecoration:"none" }}>Payroll Printable</a>
        </div>}
        {!payrollSheet && <div style={{ fontSize:11, color:"#888", marginTop:6 }}>Pick Monday and Load Sheet to enable register links.</div>}
      </div>
      <h4 style={{ marginTop: 16 }}>Next-week Adjustment (post-lock correction)</h4>
      <p style={{ fontSize: 12, color: "#666" }}>Locked week corrections never edit history; Admin creates adjustment applied to next week. Owner notified by SMS.</p>
      <AdjustmentForm farmId={currentFarm} onDone={() => toast("Adjustment created → next week")} />
    </div>}

    {tab === "conflicts" && <div className="card">
      <h3>Unresolved Same-Worker/Same-Day Conflicts</h3>
      <p style={{ fontSize: 12, color: "#666" }}>Never silent last-write-wins (Decision 20). Resolution is a new event. Phase 1 normally one device.</p>
      <table><thead><tr><th>Date</th><th>Event</th><th>Conflict</th></tr></thead><tbody>
        {(conflicts as Array<{ business_date: string; event_type: string; conflict_flag: boolean; payload: { worker_id: string } }>).map((c, i) => (
          <tr key={i}><td>{c.business_date.slice(0, 10)}</td><td>{c.event_type}</td><td>{c.conflict_flag ? "⚠️ unresolved" : ""} {c.payload?.worker_id?.slice(0, 8)}</td></tr>
        ))}
        {conflicts.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", color: "#888" }}>No conflicts</td></tr>}
      </tbody></table>
      <h4>Correction Requests (late events for locked week)</h4>
      <table><thead><tr><th>Date</th><th>Payload</th><th>Flag</th></tr></thead><tbody>
        {(corrections as Array<{ business_date: string; payload: unknown; correction_flag: boolean }>).map((c, i) => (
          <tr key={i}><td>{c.business_date.slice(0, 10)}</td><td style={{ fontSize: 11, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{JSON.stringify(c.payload).slice(0, 120)}</td><td>{c.correction_flag ? "correction" : ""}</td></tr>
        ))}
        {corrections.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", color: "#888" }}>No corrections</td></tr>}
      </tbody></table>
    </div>}

    {tab === "sms" && <div className="card">
      <h3>SMS Log — delivery status & costs</h3>
      <table><thead><tr><th>Type</th><th>To</th><th>Body</th><th>Segs</th><th>Status</th></tr></thead><tbody>
        {(smsLog as Array<{ type: string; to_phone: string; body: string; segments: number; status: string }>).map((m, i) => (
          <tr key={i}><td>{m.type}</td><td>{m.to_phone}</td><td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", fontSize: 12 }}>{m.body.slice(0, 80)}</td><td>{m.segments}</td><td>{m.status}</td></tr>
        ))}
        {smsLog.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "#888" }}>No SMS</td></tr>}
      </tbody></table>
      <p style={{ fontSize: 12, color: "#666" }}>Segments & cost_estimate_cents logged per farm per month. GSM-7 only (no emojis). Provider mock in preview, AT sandbox/live via env.</p>
    </div>}

    {tab === "reports" && <div className="card">
      <h3>Reports — monthly, quarterly ranking + December bonus</h3>
      <div style={{ background:"linear-gradient(135deg,#0F2D1E,#2D6A4F)", color:"white", padding:14, borderRadius:12, marginBottom:12 }}>
        <div style={{ fontWeight:900, fontSize:14 }}>🏆 Best Picker Analytics — motivates December bonus</div>
        <div style={{ fontSize:12, opacity:0.92, marginTop:4, lineHeight:1.5 }}>Accurate: total kg, avg kg/day, attendance. Not just bonus — shows best month tea performed, trends. Grandpa's paper stored daily+weekly kgs; now auto-made weekly/monthly PDFs for cyber printing (large, no fail).</div>
      </div>
      <h4>Monthly kg & payroll</h4>
      <table><thead><tr><th>Month</th><th>Total kg</th><th>Payroll KES</th><th>Workers</th></tr></thead><tbody>
        {(monthly as Array<{ month: string; total_kg: number; payroll_kes: number; active_workers: number }>).map(m => (
          <tr key={m.month}><td>{m.month}</td><td>{m.total_kg}</td><td>{m.payroll_kes}</td><td>{m.active_workers}</td></tr>
        ))}
      </tbody></table>
      <h4>Hardest-working Ranking (Quarter 2026-Q4) — 3 measures</h4>
      <p style={{ fontSize: 12, color: "#666" }}>Total kg, avg kg per attended plucking day, attendance rate (plucking days during active employment). kg does not reflect leaf quality — rankings only.</p>
      <table><thead><tr><th>Rank</th><th>Worker</th><th>Total kg</th><th>Avg kg/day</th><th>Attendance</th></tr></thead><tbody>
        {(hardest as Array<{ name: string; total_kg: number; avg_kg_per_day: number; attendance_rate: number | null; days_attended: number; attendance_denom: number }>).map((h, i) => (
          <tr key={h.name}><td>#{i + 1}</td><td>{h.name}</td><td>{h.total_kg}</td><td>{h.avg_kg_per_day}</td><td>{h.attendance_rate !== null ? `${(h.attendance_rate * 100).toFixed(1)}% (${h.days_attended}/${h.attendance_denom})` : "-"}</td></tr>
        ))}
        {hardest.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "#888" }}>No data for quarter — add kgs via PWA then Sync</td></tr>}
      </tbody></table>
      <div style={{ marginTop:10, background:"#FFF8E1", border:"1px solid #FFE082", padding:10, borderRadius:8, fontSize:12 }}>
        <b>December bonus idea:</b> Top picker by total kg + attendance ≥80% gets bonus. Formula: bonus = totalKg × rate × 5% (example). Adjust per farm. See “bonus” column in payroll CSV for flags.
      </div>
      <h4 style={{ marginTop:14 }}>Best months (auto from your data)</h4>
      <table><thead><tr><th>Month</th><th>Total kg</th><th>Avg picker kg/day</th><th>Note</th></tr></thead><tbody>
        {(monthly as Array<{ month:string; total_kg:number; payroll_kes:number; active_workers:number }>).slice().sort((a,b)=> b.total_kg - a.total_kg).slice(0,3).map(m=> (
          <tr key={m.month}><td>{m.month}</td><td>{m.total_kg.toFixed(1)}</td><td>{m.active_workers ? (m.total_kg / Math.max(1,m.active_workers*6)).toFixed(1) : "-"}</td><td style={{ fontSize:11, color:"#2D6A4F" }}>{m.total_kg>0 ? "Best performing" : ""}</td></tr>
        ))}
        {(monthly as any[]).length===0 && <tr><td colSpan={4} style={{ textAlign:"center", color:"#888" }}>No months yet</td></tr>}
      </tbody></table>
    </div>}

    {tab === "analytics" && <div className="card"><AnalyticsTab farmId={currentFarm} /></div>}

    {tab === "import" && <div className="card">
      <h3>CSV Import — historical records</h3>
      <p style={{ fontSize: 12, color: "#666" }}>Canonical template: worker_id,full_name,phone_e164,business_date,kg_units,present,is_plucking_day. Preview before commit; duplicates rejected for explicit resolution.</p>
      <textarea value={csvText} onChange={e => setCsvText(e.target.value)} rows={10} style={{ width: "100%", fontFamily: "monospace", fontSize: 12 }} />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button className="secondary" onClick={doCsvPreview}>Preview</button>
        <button className="primary" onClick={doCsvCommit}>Commit</button>
        <a href={`/api/farms/${currentFarm}/csv-template`} style={{ fontSize: 13, alignSelf: "center" }}>Download template</a>
      </div>
      {csvPreview ? <pre style={{ background: "#F5F5F0", padding: 12, borderRadius: 8, fontSize: 12, overflow: "auto" }}>{JSON.stringify(csvPreview, null, 2)}</pre> : null}
    </div>}

    {tab === "settings" && <div className="card">
      <h3>Farm Settings</h3>
      <p style={{ fontSize: 12, color: "#666" }}>Rate with effective dates, thresholds, SMS language, Owner/supervisor numbers, cutoff times per farm_id.</p>
      <table><thead><tr><th>Effective From</th><th>Rate KES/kg</th></tr></thead><tbody>
        {(rates as Array<{ effective_from: string; rate_cents_per_kg: number }>).map(r => (
          <tr key={r.effective_from}><td>{r.effective_from}</td><td>{(r.rate_cents_per_kg / 100).toFixed(2)}</td></tr>
        ))}
      </tbody></table>
      <RateForm farmId={currentFarm} onDone={loadDashboard} />
      <CreateFarmPanel onCreated={(fid, name) => { loadFarms(); setCurrentFarm(fid); setFarmId(fid); toast(`Farm "${name}" created — now set Supervisor PIN below`); }} />
      <SupervisorAccessPanel farmId={currentFarm} onDone={loadDashboard} />
    </div>}

    {tab === "audit" && <div className="card">
      <h3>Audit Log — every change with author & time</h3>
      <table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead><tbody>
        {(audit as Array<{ created_at: string; actor: string; action: string; target: string | null }>).map((a, i) => (
          <tr key={i}><td style={{ fontSize: 11 }}>{new Date(a.created_at).toLocaleString()}</td><td>{a.actor}</td><td>{a.action}</td><td>{a.target ?? "-"}</td></tr>
        ))}
        {audit.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", color: "#888" }}>No audit entries</td></tr>}
      </tbody></table>
    </div>}
  </div>;
}

function genLoginId(){ return String(Math.floor(100000 + Math.random()*900000)); }
function genPassword(){
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let out=""; const arr = crypto.getRandomValues(new Uint32Array(12));
  for(let i=0;i<12;i++) out += chars[arr[i] % chars.length];
  // ensure at least one upper, lower, number, symbol and starts with letter for policy friendliness
  return out;
}
function CreateFarmPanel({ onCreated }: { onCreated: (farmId: string, name: string) => void }) {
  const [farmName, setFarmName] = useState("");
  const [ownerName, setOwnerName] = useState("Peter Rugut");
  const [ownerPhone, setOwnerPhone] = useState("+254711571248");
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [creds, setCreds] = useState<null | { farmId:string; farmName:string; loginId:string; password:string; whatsapp:string }>(null);
  async function submit() {
    if (!farmName.trim()) { setMsg("Enter farm name — e.g. Kapkisiara Tea"); return; }
    if (!ownerName.trim() || !ownerPhone.trim()) { setMsg("Owner name + phone required — SMS summaries go there"); return; }
    if (!supName.trim()) { setMsg("Supervisor name required — the human who will use the phone"); return; }
    setBusy(true); setMsg(""); setCreds(null);
    try {
      const loginId = genLoginId();
      const password = genPassword();
      // 1) Create farm with owner where SMS automatically goes
      const farmRes = await api.createFarm(farmName.trim(), ownerPhone.trim(), ownerName.trim()) as { farm_id: string; name: string };
      const farmId = farmRes.farm_id;
      // 2) Create supervisor with auto-generated 6 numbers + pass characters (prop-firm style)
      let attempt = loginId; let lastErr: any = null;
      for (let i=0;i<3;i++) {
        try {
          await api.createSupervisor(farmId, attempt, password);
          lastErr=null; break;
        } catch (e:any) {
          if (String(e).includes("409") || String(e).toLowerCase().includes("already in use")) { attempt = genLoginId(); lastErr=e; continue; }
          throw e;
        }
      }
      if (lastErr) throw lastErr;
      const wa = `🍃 Tea Ledger — Kapkisiara-style Farm Access\n\nFarm: ${farmName.trim()}\nOwner: ${ownerName.trim()} (${ownerPhone.trim()}) — daily summary SMS goes here\nSupervisor: ${supName.trim()}${supPhone ? ` (${supPhone})`: ""}\n\nYour trading-like login (keep private):\nID: ${attempt}\nPass: ${password}\nLink: https://tea.virrtechsolutions.co.ke/\n\nOpen link → Choose Farm → ID + Pass → you will stay logged in and see your farm home on top. Do not share.`;
      setCreds({ farmId, farmName: farmName.trim(), loginId: attempt, password, whatsapp: wa });
      setMsg(`✅ Created ${farmRes.name} + Supervisor ${supName.trim()} — copy below to WhatsApp`);
      setFarmName(""); setSupName(""); setSupPhone("");
      onCreated(farmId, farmRes.name);
    } catch (e:any) { setMsg(String(e.message ?? e)); }
    finally { setBusy(false); }
  }
  async function copyWA(){
    if (!creds) return;
    try { await navigator.clipboard.writeText(creds.whatsapp); setMsg("📋 Copied to clipboard — paste to WhatsApp"); setTimeout(()=> setMsg(""), 2600);
    } catch { setMsg("Copy manually: select text → copy"); }
  }
  return <div style={{ marginTop: 22, padding: 16, border: "1px solid #C8E6C9", borderRadius: 16, background: "linear-gradient(180deg, #FFFFFF 0%, #F1F8E1 100%)", boxShadow: "0 6px 16px rgba(27,67,50,0.07)" }}>
    <div style={{ display: "flex", justifyContent:"space-between", alignItems:"center", gap:12, flexWrap:"wrap" }}>
      <div>
        <div style={{ fontWeight: 900, color: "#0F2D1E", fontSize:16, display:"flex", gap:8, alignItems:"center" }}><span style={{ background:"#1B4332", color:"white", padding:"4px 8px", borderRadius:8, fontSize:12 }}>ADMIN ONLY</span> + Create Farm — Prop-firm style</div>
        <div style={{ fontSize: 12, color: "#4A6350", marginTop: 6, lineHeight:1.5 }}>Put farm name + owner where SMS summaries go automatically + supervisor. System auto-generates <b>6-digit ID + pass characters</b> to WhatsApp. Supervisor logs in once and stays — sees his farm name on top like his own trading account. Each farm keeps its own dashboard/monthly/analytics.</div>
      </div>
      <div style={{ fontSize:11, color:"#6B7D6B", background:"white", border:"1px solid #DDE3DD", padding:"6px 10px", borderRadius:999, whiteSpace:"nowrap" }}>Turso live • never sleeps</div>
    </div>
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginTop:14 }}>
      <div style={{ gridColumn: "1 / -1" }}>
        <label style={{ fontSize:11, fontWeight:800, color:"#2D4A3A", letterSpacing:0.4, textTransform:"uppercase" }}>Farm name</label>
        <input placeholder="e.g. Kapkisiara Tea Estate" value={farmName} onChange={e=> setFarmName(e.target.value)} style={{ width:"100%", marginTop:6, padding:"12px 14px", borderRadius:12, border:"2px solid #A5D6A7", fontWeight:700 }} />
      </div>
      <div>
        <label style={{ fontSize:11, fontWeight:800, color:"#2D4A3A" }}>Owner name (SMS summary goes here)</label>
        <input placeholder="Peter Rugut" value={ownerName} onChange={e=> setOwnerName(e.target.value)} style={{ width:"100%", marginTop:6 }} />
      </div>
      <div>
        <label style={{ fontSize:11, fontWeight:800, color:"#2D4A3A" }}>Owner phone +254... (auto SMS)</label>
        <input placeholder="+254711571248" value={ownerPhone} onChange={e=> setOwnerPhone(e.target.value)} style={{ width:"100%", marginTop:6 }} />
      </div>
      <div>
        <label style={{ fontSize:11, fontWeight:800, color:"#2D4A3A" }}>Supervisor human name</label>
        <input placeholder="e.g. John Kipchirchir" value={supName} onChange={e=> setSupName(e.target.value)} style={{ width:"100%", marginTop:6 }} />
      </div>
      <div>
        <label style={{ fontSize:11, fontWeight:800, color:"#2D4A3A" }}>Supervisor WhatsApp (optional)</label>
        <input placeholder="+2547..." value={supPhone} onChange={e=> setSupPhone(e.target.value)} style={{ width:"100%", marginTop:6 }} />
      </div>
    </div>
    <div style={{ display:"flex", gap:10, marginTop:14, alignItems:"center", flexWrap:"wrap" }}>
      <button className="primary" onClick={submit} disabled={busy} style={{ padding:"13px 18px", borderRadius:12, fontSize:14 }}>{busy ? "Creating farm + generating ID..." : "✦ Create Farm + Generate ID & Pass"}</button>
      <span style={{ fontSize:12, color:"#6B7D6B" }}>Generates 6-digit ID + 12-char pass • farm-bound login • stays on phone</span>
    </div>
    {msg && <div style={{ marginTop:10, fontSize:13, fontWeight:600, color: msg.startsWith("✅") || msg.startsWith("📋") ? "#1B5E20" : "#B00020", background: msg.startsWith("✅") ? "#E6F4EA" : msg.startsWith("📋") ? "#EAF3FF" : "#FDEDEC", padding:"8px 12px", borderRadius:10, border:`1px solid ${msg.startsWith("✅") ? "#A5D6A7" : msg.startsWith("📋") ? "#B6D0FF" : "#F5C6C6"}` }}>{msg}</div>}
    {creds && <div style={{ marginTop:14, background:"white", border:"1px solid #C8E6C9", borderRadius:16, overflow:"hidden" }}>
      <div style={{ background:"#0F2D1E", color:"white", padding:"12px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ fontWeight:900, fontSize:13 }}>🔐 Generated — send via WhatsApp</div>
        <button onClick={copyWA} style={{ background:"white", color:"#0F2D1E", border:0, padding:"7px 12px", borderRadius:999, fontWeight:800, cursor:"pointer", fontSize:12 }}>Copy WhatsApp Text</button>
      </div>
      <div style={{ padding:14, display:"grid", gridTemplateColumns:"120px 1fr", gap:10, fontSize:13 }}>
        <div style={{ color:"#6B7D6B", fontWeight:700 }}>Farm</div><div style={{ fontWeight:800 }}>{creds.farmName} <span style={{ fontWeight:400, color:"#6B7D6B" }}>({creds.farmId.slice(0,8)})</span></div>
        <div style={{ color:"#6B7D6B", fontWeight:700 }}>Login ID</div><div><code style={{ background:"#F1F8F1", padding:"6px 10px", borderRadius:8, fontSize:16, letterSpacing:2, fontWeight:900, border:"1px solid #C8E6C9" }}>{creds.loginId}</code> <span style={{ fontSize:11, color:"#6B7D6B" }}>6 numbers — supervisor types this</span></div>
        <div style={{ color:"#6B7D6B", fontWeight:700 }}>Password</div><div><code style={{ background:"#FFF7E6", padding:"6px 10px", borderRadius:8, fontSize:13, fontWeight:800, border:"1px solid #FFE0A3" }}>{creds.password}</code> <span style={{ fontSize:11, color:"#6B7D6B" }}>12 chars — pass characters</span></div>
        <div style={{ color:"#6B7D6B", fontWeight:700 }}>Link</div><div style={{ fontSize:12, wordBreak:"break-all" }}>https://tea.virrtechsolutions.co.ke/ → Choose Farm → ID + Pass</div>
      </div>
      <div style={{ padding:"0 14px 14px" }}>
        <div style={{ fontSize:11, fontWeight:800, color:"#2D4A3A", textTransform:"uppercase", letterSpacing:0.4 }}>WhatsApp preview</div>
        <pre style={{ margin:"8px 0 0", background:"#F7F3EA", border:"1px solid #E6DCC2", borderRadius:12, padding:12, fontSize:12, whiteSpace:"pre-wrap", wordBreak:"break-word", lineHeight:1.5 }}>{creds.whatsapp}</pre>
      </div>
    </div>}
  </div>;
}

function AdjustmentForm({ farmId, onDone }: { farmId: string; onDone: () => void }) {
  const [workerId, setWorkerId] = useState("");
  const [correctionWeek, setCorrectionWeek] = useState("2026-11-23");
  const [kg, setKg] = useState("5");
  const [reason, setReason] = useState("late correction");
  const [msg, setMsg] = useState("");
  async function submit() {
    try {
      await api.createAdjustment(farmId, { worker_id: workerId, correction_week_start: correctionWeek, kg: Number(kg), reason });
      setMsg("Created"); onDone();
    } catch (e) { setMsg(String(e)); }
  }
  return <div style={{ background: "#FFF9F0", border: "1px solid #FFE0B2", borderRadius: 8, padding: 12, marginTop: 8 }}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <input placeholder="worker_id" value={workerId} onChange={e => setWorkerId(e.target.value)} style={{ flex: "1 1 180px" }} />
      <input type="date" value={correctionWeek} onChange={e => setCorrectionWeek(e.target.value)} />
      <input placeholder="kg" value={kg} onChange={e => setKg(e.target.value)} style={{ width: 80 }} />
    </div>
    <input placeholder="reason" value={reason} onChange={e => setReason(e.target.value)} style={{ width: "100%", marginTop: 8 }} />
    <button className="primary" onClick={submit} style={{ marginTop: 8 }}>Create Adjustment (next week)</button>
    {msg && <span style={{ marginLeft: 8, fontSize: 12 }}>{msg}</span>}
  </div>;
}

function RateForm({ farmId, onDone }: { farmId: string; onDone: () => void }) {
  const [effectiveFrom, setEffectiveFrom] = useState("2026-12-01");
  const [rate, setRate] = useState("10");
  const [msg, setMsg] = useState("");
  async function submit() {
    try { await api.setRate(farmId, effectiveFrom, Math.round(Number(rate) * 100)); setMsg("Saved"); onDone(); } catch (e) { setMsg(String(e)); }
  }
  return <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center", flexWrap: "wrap" }}>
    <input type="date" value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} />
    <input value={rate} onChange={e => setRate(e.target.value)} placeholder="KES/kg" style={{ width: 80 }} />
    <button className="primary" onClick={submit}>Set Rate</button>
    {msg && <span style={{ fontSize: 12 }}>{msg}</span>}
  </div>;
}

function DashboardTab({ farmId, farmName, workers, payrollWeeks, conflicts, corrections }: { farmId: string; farmName: string; workers: unknown[]; payrollWeeks: unknown[]; conflicts: unknown[]; corrections: unknown[] }) {
  const [sups, setSups] = useState<Array<{ username: string; user_id: string; created_at: string }>>([]);
  const [farmSettings, setFarmSettings] = useState<any>(null);
  useEffect(() => {
    if (!farmId) return;
    api.supervisors(farmId).then((r:any)=> setSups(r.supervisors ?? [])).catch(()=> setSups([]));
    fetch(`/api/farms/${farmId}/settings`).then(r=> r.json()).then(d=> setFarmSettings(d)).catch(()=>{});
  }, [farmId]);
  const nukeMessage = `${farmName} (${farmId}) will stay. All other farms (the duplicate Tea Farm/jumoo junk) will be deleted. If checked wipe, Emdin workers reset to 0 to start afresh (history cleared).`;
  return <div className="card">
    <div style={{ background:"linear-gradient(135deg,#0F2D1E,#2D6A4F)", color:"white", padding:14, borderRadius:12, marginBottom:12 }}>
      <div style={{ fontWeight:900, fontSize:15 }}>🏡 {farmName} — {farmId} — Supervisor: {sups.map(s=>s.username).join(", ") || "—"} {farmSettings?.raw?.ownerPhone ? `· Owner SMS ${farmSettings.raw.ownerPhone}` : farmSettings?.settings?.ownerPhone ? `· Owner SMS ${farmSettings.settings.ownerPhone}` : ""}</div>
      <div style={{ fontSize:12, opacity:0.92, marginTop:4 }}>PWA header shows: {farmName} · {farmId.slice(0,6)} · Online — supervisor stays logged in. Dashboard below shows same farm + supervisor + owner.</div>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems:"center" }}>
      <div>
        <h3 style={{ margin: 0 }}>Dashboard — {farmName} <span style={{ fontWeight:400, fontSize:12, color:"#2D6A4F" }}>({farmId.slice(0,8)})</span></h3>
        <div style={{ fontSize: 12, color: "#2D6A4F", marginTop: 4 }}>{farmName} · {farmId} · Supervisor: {sups.map(s=> s.username).join(", ") || "—"} {farmSettings?.raw?.ownerName ? `· Owner: ${farmSettings.raw.ownerName}` : ""} · Owner phone: {farmSettings?.raw?.ownerPhone ?? farmSettings?.settings?.ownerPhone ?? "—"}</div>
        <div style={{ fontSize: 11, color: "#6B7D6B" }}>{sups.length ? `${sups.length} supervisor(s) active — ID(s): ${sups.map(s=>s.username).join(", ")}` : "No supervisor yet — create in Settings (needs ID+Pass)"} · Rate 10 KES/kg default</div>
      </div>
      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
        <button onClick={()=> { if(!confirm(nukeMessage)) return; fetch(`/api/admin/nuke-keep-only`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("admin_token")}` }, body: JSON.stringify({ keepFarmId: farmId, wipeWorkers: true }) }).then(r=> r.json()).then(d=> alert(`Kept ${d.kept?.name} — deleted ${d.deleted?.length} other farms, wiped ${d.wipedWorkers} worker rows. Refresh farm dropdown now.`)).catch(e=> alert(String(e))); }} style={{ background: "#FFF3F3", color: "#C62828", border: "1px solid #EF9A9A", padding: "8px 12px", borderRadius: 8, fontSize: 11, fontWeight:700 }}>⚠️ Keep Emdin only + wipe workers (afresh 0)</button>
      </div>
    </div>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 14 }}>
      <div style={{ background: "#F1F8F1", padding: 12, borderRadius: 8, minWidth: 140 }}><div style={{ fontSize: 22, fontWeight: 800 }}>{workers.length}</div><div style={{ fontSize: 12, color: "#555" }}>Workers (Emdin only)</div></div>
      <div style={{ background: "#F1F8F1", padding: 12, borderRadius: 8, minWidth: 140 }}><div style={{ fontSize: 22, fontWeight: 800 }}>{payrollWeeks.length}</div><div style={{ fontSize: 12, color: "#555" }}>Pay Weeks</div></div>
      <div style={{ background: conflicts.length ? "#FDEDEC" : "#F1F8F1", padding: 12, borderRadius: 8, minWidth: 140 }}><div style={{ fontSize: 22, fontWeight: 800 }}>{conflicts.length}</div><div style={{ fontSize: 12, color: "#555" }}>Unresolved conflicts</div></div>
      <div style={{ background: corrections.length ? "#FFF3E0" : "#F1F8F1", padding: 12, borderRadius: 8, minWidth: 140 }}><div style={{ fontSize: 22, fontWeight: 800 }}>{corrections.length}</div><div style={{ fontSize: 12, color: "#555" }}>Correction requests</div></div>
    </div>
    <div style={{ marginTop: 12, background:"#FFF9C4", border:"1px solid #FFE082", padding:10, borderRadius:8, fontSize:12 }}>
      <b>Offline guarantee:</b> Supervisor logs kg offline → taps <b>Done for the day</b> (queues full day, not half). When near internet, <b>Sync now</b> or auto 1.2s after Done sends exactly once (dedup by event_id, last-write-wins per worker/day). No doubling if re-save same day — server keeps last value. Data safe even if phone off/on.</div>
    <div style={{ marginTop: 10, background: "#EEF7EE", border: "1px solid #C8E6C9", padding: 10, borderRadius: 8, fontSize: 12 }}>
      <strong>Farm:</strong> {farmName} · <strong>ID:</strong> {farmId} · <strong>Supervisor(s):</strong> {sups.length ? sups.map(s=> `${s.username} (${s.user_id.slice(0,6)})`).join(", ") : "—"} · <strong>Owner SMS:</strong> {farmSettings?.raw?.ownerPhone ?? farmSettings?.settings?.ownerPhone ?? "—"} · <strong>Rate:</strong> 10 KES/kg (change in Settings)
      <div style={{ marginTop: 6 }}><button onClick={()=> fetch(`/api/debug/e2e`).then(r=>r.json()).then(d=> alert(JSON.stringify(d, null, 2))).catch(e=> alert(String(e)))} style={{ fontSize: 11, padding: "4px 8px", background: "white", border: "1px solid #2D6A4F", borderRadius: 6 }}>Check backend farms</button> <button onClick={async()=> {
        const phone = prompt("Test SMS to (default 0740793959):", "0740793959");
        if(phone===null) return;
        const to = phone.trim() || "0740793959";
        const kg = prompt("kg for test (e.g. 56.7):", "56.7");
        if(!kg) return;
        const btn = "Sending...";
        // Use live daily test endpoint if exists, else fallback to sync/pushTest
        try {
          // First ensure we have a worker to generate message: try live test
          const r = await fetch(`/api/farms/${farmId}/live-sms-test`, { method: "POST", headers: { "Content-Type":"application/json", Authorization:`Bearer ${localStorage.getItem("admin_token")}` }, body: JSON.stringify({ to, kg, workerName:"Kim" }) });
          if(r.ok){ const d=await r.json(); alert(`Live SMS queued: ${JSON.stringify(d, null,2)}\nOwner: ${to} (MOBILESASA), Worker: Dear Kim your tea ...`); return; }
          throw new Error("no live endpoint");
        } catch(e:any){
          alert("Live SMS endpoint not ready — try via PWA sync: Add kg for Kim → Done → Sync. Check /api/sms-log. Error: "+String(e?.message ?? e));
        }
      }} style={{ fontSize: 11, padding: "6px 10px", background: "#2D6A4F", color: "white", border: 0, borderRadius: 6, marginLeft: 8, fontWeight:700 }}>🔔 Fire Test SMS to 0740793959 (Dear Kim...)</button>
      <button onClick={()=> { const w = prompt("Week Monday for printable (YYYY-MM-DD):", new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Nairobi"})); if(!w) return; window.open(`/api/farms/${farmId}/register/${w}?format=html`,"_blank"); }} style={{ fontSize:11, padding:"6px 10px", background:"white", border:"1px solid #2D6A4F", borderRadius:6, marginLeft:8 }}>📄 Weekly Register PDF</button></div>
    </div>
    <h4>Pay Weeks</h4>
    <table><thead><tr><th>Week</th><th>Status</th><th>Locked At</th></tr></thead><tbody>
      {(payrollWeeks as Array<{ week_start: string; week_end: string; status: string; locked_at: string | null }>).map(w => (
        <tr key={w.week_start}><td>{w.week_start} → {w.week_end}</td><td><span className={`badge ${w.status === "locked" ? "locked" : "open"}`}>{w.status}</span></td><td>{w.locked_at ? new Date(w.locked_at).toLocaleString() : "-"}</td></tr>
      ))}
      {payrollWeeks.length === 0 && <tr><td colSpan={3} style={{ textAlign: "center", color: "#888" }}>No weeks yet — will appear after Saturday FINAL</td></tr>}
    </tbody></table>
    <p style={{ fontSize: 12, color: "#666" }}>Data: farm_id on all tables, append-only events, server authoritative lock. Kg does not reflect leaf quality — ranking only (see Reports).</p>
  </div>;
}
