// Single-codebase hybrid: web uses relative /api, Android wrapper uses live Vercel URL
// When running inside Capacitor (file:// or capacitor://), relative /api would fail → use live API.
export const LIVE_API_URL = "https://tea.virrtechsolutions.co.ke";

export function isNativeWrapper(): boolean {
  try {
    // Capacitor injects window.Capacitor
    const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };
    if (w.Capacitor?.isNativePlatform?.()) return true;
    if (w.Capacitor?.getPlatform?.() && w.Capacitor.getPlatform() !== "web") return true;
    // Fallback: custom protocol used by Capacitor/Android WebView
    if (window.location.protocol === "capacitor:" || window.location.protocol === "file:") return true;
    if (window.location.hostname === "localhost" && window.location.port === "") return false;
  } catch {}
  return false;
}

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (isNativeWrapper()) return `${LIVE_API_URL}${p}`;
  return p;
}
