/**
 * Tauri 2: `emitTo("main", …)` often misses webview listeners. Use an explicit Webview target.
 * Chat lives in the same `main` window as the orb (see OlliMonolith); there is no separate panel webview.
 */
export const MAIN_WEBVIEW_TARGET = { kind: "Webview" as const, label: "main" };
