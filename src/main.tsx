import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";

/** Before paint so main/settings window CSS applies on first frame. */
if ("__TAURI_INTERNALS__" in window || "__TAURI__" in window) {
  const w = new URLSearchParams(window.location.search).get("olliWin");
  document.documentElement.dataset.olliWin = w === "settings" ? "settings" : "orb";
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
