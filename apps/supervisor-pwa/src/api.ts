import { apiUrl, LIVE_API_URL } from "./apiBase.js";
export async function pushEvents(events: unknown[]) {
  const res = await fetch(apiUrl("/api/sync/push"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ events }) });
  if (!res.ok) throw new Error(`push failed ${res.status}`);
  return res.json();
}
export async function pullEvents(farmId: string, since: number | null) {
  const base = isNative() ? LIVE_API_URL : window.location.origin;
  function isNative(){ try{ const w=window as unknown as {Capacitor?:{isNativePlatform?:()=>boolean}}; return !!w.Capacitor?.isNativePlatform?.(); }catch{ return false } }
  const url = new URL("/api/sync/pull", base);
  url.searchParams.set("farm_id", farmId);
  if (since !== null) url.searchParams.set("since", String(since));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`pull failed ${res.status}`);
  return res.json();
}
