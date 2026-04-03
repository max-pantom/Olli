import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { isTauriRuntime } from "./tauriEnv";

const SETTINGS_LABEL = "olli-settings";

function settingsEntryUrl(): string {
  return new URL("?olliWin=settings", window.location.href).href;
}

/** Opens (or focuses) the larger settings webview window. */
export async function openOlliSettingsWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  const existing = await WebviewWindow.getByLabel(SETTINGS_LABEL);
  if (existing) {
    // Same float layer as orb + chat; otherwise this window sits under them forever.
    await existing.setAlwaysOnTop(true);
    await existing.show();
    await existing.setFocus();
    return;
  }
  const w = new WebviewWindow(SETTINGS_LABEL, {
    url: settingsEntryUrl(),
    title: "Olli — Settings",
    width: 560,
    height: 640,
    minWidth: 440,
    minHeight: 480,
    resizable: true,
    transparent: false,
    decorations: true,
    shadow: true,
    /** Must match main + panel or the settings UI is unusable (hidden under always-on-top canvases). */
    alwaysOnTop: true,
    visible: true,
    center: true,
  });
  w.once("tauri://error", (e) => {
    console.error("olli-settings failed", e);
  });
}
