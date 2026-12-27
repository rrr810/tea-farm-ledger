import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";
// FIX stuck PWA SW that hijacks /admin → unregister on admin pages
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(()=>{});
  // @ts-ignore
  if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage?.({type:"SKIP_WAITING"});
}
createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
