import { Menu, MenuItem, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { emitTo } from "@tauri-apps/api/event";
import { MAIN_WEBVIEW_TARGET } from "./panelPlacement";
import {
  type OlliThemeId,
  getStoredCharacter,
  getStoredDragEnabled,
  getStoredProvider,
  getStoredTheme,
  setStoredCharacter,
  setStoredProvider,
  setStoredTheme,
  type OlliProviderId,
} from "./ollieSettings";
import { applyTheme } from "./applyTheme";
import { openOlliSettingsWindow } from "./openSettingsWindow";

function refreshLocalWindows() {
  window.dispatchEvent(new CustomEvent("olli-local-settings-changed"));
}

async function syncSettingsToMain() {
  await emitTo(MAIN_WEBVIEW_TARGET, "olli-sync-settings", {
    provider: getStoredProvider(),
    theme: getStoredTheme(),
    character: getStoredCharacter(),
    dragEnabled: getStoredDragEnabled(),
  });
}

function pickProvider(p: OlliProviderId) {
  setStoredProvider(p);
  refreshLocalWindows();
  void syncSettingsToMain();
}

function pickTheme(t: OlliThemeId) {
  setStoredTheme(t);
  applyTheme(t);
  refreshLocalWindows();
  void syncSettingsToMain();
}

function pickCharacter(id: string) {
  setStoredCharacter(id);
  refreshLocalWindows();
  void syncSettingsToMain();
}

async function checkUpdates() {
  try {
    const update = await check();
    if (!update) {
      window.alert("You’re on the latest version (no update feed returned a newer build).");
      return;
    }
    const ok = window.confirm(`Update to ${update.version}?\n\n${update.body ?? ""}`);
    if (!ok) return;
    await update.downloadAndInstall();
    await relaunch();
  } catch (e) {
    window.alert(
      `Update check failed: ${e instanceof Error ? e.message : String(e)}\n\nConfigure updater endpoints and signing keys in tauri.conf.json.`,
    );
  }
}

/** Native menubar. Call once from the main (orb) canvas webview. */
export async function installAppMenu() {
  const shortcutsMenu = await Submenu.new({
    text: "Shortcuts",
    items: [
      await MenuItem.new({
        id: "kb_hide",
        text: "⌘⇧O — Show or hide main canvas",
        enabled: false,
      }),
      await MenuItem.new({
        id: "kb_chat",
        text: "⌘⇧C — Toggle chat canvas",
        enabled: false,
      }),
      await MenuItem.new({
        id: "kb_park",
        text: "⌘⇧P — Park main canvas in corner",
        enabled: false,
      }),
      await MenuItem.new({
        id: "kb_focus",
        text: "⌘⇧B — Show main canvas & focus",
        enabled: false,
      }),
      await MenuItem.new({
        id: "kb_settings",
        text: "⌘⇧, — Settings window",
        enabled: false,
      }),
    ],
  });

  const olliMenu = await Submenu.new({
    text: "Olli",
    items: [
      await MenuItem.new({
        id: "olli_about",
        text: "About Olli",
        action: async () => {
          const { getVersion } = await import("@tauri-apps/api/app");
          const v = await getVersion();
          window.alert(`Olli — desktop companion (orb + chat canvases)\nVersion ${v}`);
        },
      }),
      await PredefinedMenuItem.new({ item: "Separator" }),
      await MenuItem.new({
        id: "olli_check_updates",
        text: "Check for Updates…",
        action: () => void checkUpdates(),
      }),
    ],
  });

  const modelMenu = await Submenu.new({
    text: "Model",
    items: [
      await MenuItem.new({
        id: "m_codex",
        text: "Codex (OpenAI-compatible)",
        action: () => pickProvider("codex"),
      }),
      await MenuItem.new({
        id: "m_codex_app",
        text: "Codex (app server · WebSocket)",
        action: () => pickProvider("codex-app"),
      }),
      await MenuItem.new({
        id: "m_claude",
        text: "Claude (Anthropic)",
        action: () => pickProvider("claude"),
      }),
      await MenuItem.new({
        id: "m_gemini",
        text: "Gemini (Google)",
        action: () => pickProvider("gemini"),
      }),
      await MenuItem.new({
        id: "m_copilot",
        text: "Copilot (OpenAI-compatible proxy)",
        action: () => pickProvider("copilot"),
      }),
    ],
  });

  const themeMenu = await Submenu.new({
    text: "Theme",
    items: [
      await MenuItem.new({
        id: "t_peach",
        text: "Peach",
        action: () => pickTheme("peach"),
      }),
      await MenuItem.new({
        id: "t_midnight",
        text: "Midnight",
        action: () => pickTheme("midnight"),
      }),
      await MenuItem.new({
        id: "t_cloud",
        text: "Cloud",
        action: () => pickTheme("cloud"),
      }),
      await MenuItem.new({
        id: "t_moss",
        text: "Moss",
        action: () => pickTheme("moss"),
      }),
    ],
  });

  const charMenu = await Submenu.new({
    text: "Character",
    items: [
      await MenuItem.new({
        id: "c_orb",
        text: "Classic orb (gradient)",
        action: () => pickCharacter("orb"),
      }),
      await MenuItem.new({
        id: "c_sprite",
        text: "HEVC video: sprite (characters/sprite.mov)",
        action: () => pickCharacter("sprite"),
      }),
      await MenuItem.new({
        id: "c_buddy",
        text: "HEVC video: buddy (characters/buddy.mov)",
        action: () => pickCharacter("buddy"),
      }),
    ],
  });

  const settingsMenu = await Submenu.new({
    text: "Settings",
    items: [
      await MenuItem.new({
        id: "olli_settings_win",
        text: "Open Settings Window…",
        action: () => void openOlliSettingsWindow(),
      }),
    ],
  });

  const menu = await Menu.new({
    items: [olliMenu, shortcutsMenu, modelMenu, themeMenu, charMenu, settingsMenu],
  });

  await menu.setAsAppMenu();
  applyTheme(getStoredTheme());
  refreshLocalWindows();
  await syncSettingsToMain();
}
