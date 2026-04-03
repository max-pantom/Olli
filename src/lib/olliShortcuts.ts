import { PhysicalPosition } from "@tauri-apps/api/dpi";
import { monitorFromPoint } from "@tauri-apps/api/window";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { openOlliSettingsWindow } from "./openSettingsWindow";
import {
  dispatchOlliAppEvent,
  OLLI_APP_CLOSE_CHAT,
  OLLI_APP_CORNER_FAILED,
  OLLI_APP_CORNER_PARKED,
  OLLI_APP_MAIN_SHOW,
  OLLI_APP_OPEN_CHAT,
  OLLI_APP_TOGGLE_CHAT,
} from "./olliAppEvents";

const SHORTCUTS = [
  "CommandOrControl+Shift+O",
  "CommandOrControl+Shift+C",
  "CommandOrControl+Shift+P",
  "CommandOrControl+Shift+B",
  "CommandOrControl+Shift+Comma",
] as const;

async function mainCanvas() {
  return WebviewWindow.getByLabel("main");
}

async function parkMainCanvas() {
  const main = await mainCanvas();
  if (!main) return;
  const pos = await main.outerPosition();
  const size = await main.outerSize();
  const mon = await monitorFromPoint(
    pos.x + Math.floor(size.width / 2),
    pos.y + Math.floor(size.height / 2),
  );
  if (!mon) return;
  const wa = mon.workArea;
  const margin = 20;
  const x = wa.position.x + wa.size.width - size.width - margin;
  const y = wa.position.y + wa.size.height - size.height - margin;
  try {
    await main.setPosition(new PhysicalPosition(x, y));
    dispatchOlliAppEvent(OLLI_APP_CORNER_PARKED);
  } catch {
    dispatchOlliAppEvent(OLLI_APP_CORNER_FAILED);
  }
}

function onShortcut(id: (typeof SHORTCUTS)[number]) {
  if (id === "CommandOrControl+Shift+O") {
    void (async () => {
      try {
        const main = await mainCanvas();
        if (!main) return;
        const vis = await main.isVisible();
        if (vis) {
          await main.hide();
          dispatchOlliAppEvent(OLLI_APP_CLOSE_CHAT);
        } else {
          await main.show();
          await main.setFocus();
          dispatchOlliAppEvent(OLLI_APP_MAIN_SHOW);
        }
      } catch {
        /* ignore */
      }
    })();
    return;
  }
  if (id === "CommandOrControl+Shift+C") {
    dispatchOlliAppEvent(OLLI_APP_TOGGLE_CHAT);
    return;
  }
  if (id === "CommandOrControl+Shift+P") {
    void parkMainCanvas();
    return;
  }
  if (id === "CommandOrControl+Shift+B") {
    void (async () => {
      try {
        const main = await mainCanvas();
        if (!main) return;
        await main.show();
        await main.setFocus();
        dispatchOlliAppEvent(OLLI_APP_MAIN_SHOW);
        dispatchOlliAppEvent(OLLI_APP_OPEN_CHAT);
      } catch {
        /* ignore */
      }
    })();
    return;
  }
  if (id === "CommandOrControl+Shift+Comma") {
    void openOlliSettingsWindow();
  }
}

/** Register once from the main canvas — app-wide hotkeys. */
export async function registerOlliGlobalShortcuts(): Promise<() => void> {
  const { register, unregister } = await import("@tauri-apps/plugin-global-shortcut");

  for (const s of SHORTCUTS) {
    await register(s, (e) => {
      if (e.state === "Pressed") onShortcut(s);
    });
  }

  return () => {
    void Promise.all(SHORTCUTS.map((s) => unregister(s))).catch(() => {});
  };
}
