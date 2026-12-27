import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator && !location.pathname.startsWith("/admin")) { navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(()=>{}); }
