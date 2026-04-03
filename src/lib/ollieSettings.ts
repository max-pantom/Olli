import type { OlliProviderId } from "../types/olli";

export type { OlliProviderId };

export type OlliThemeId = "peach" | "midnight" | "cloud" | "moss";

const K = {
  provider: "olli.provider",
  theme: "olli.theme",
  character: "olli.character",
  dragEnabled: "olli.drag_enabled",
  onboarding: "olli.onboarding_done",
  codexAppServerUrl: "olli.codex_app_server_url",
  codexAppServerModel: "olli.codex_app_server_model",
  codexAppServerCwd: "olli.codex_app_server_cwd",
} as const;

export const DEFAULT_CODEX_APP_SERVER_URL = "ws://127.0.0.1:4500";
export const DEFAULT_CODEX_APP_SERVER_MODEL = "gpt-4o";

export const DEFAULT_PROVIDER: OlliProviderId = "codex";
export const DEFAULT_THEME: OlliThemeId = "midnight";
/** Video basename without extension under `/public/characters/`. Use `"orb"` for the classic gradient orb. */
export const DEFAULT_CHARACTER = "orb";
export const DEFAULT_DRAG_ENABLED = true;

export function getStoredProvider(): OlliProviderId {
  try {
    const v = localStorage.getItem(K.provider) as OlliProviderId | null;
    if (
      v === "claude" ||
      v === "codex" ||
      v === "codex-app" ||
      v === "gemini" ||
      v === "copilot"
    )
      return v;
  } catch {
    /* ignore */
  }
  return DEFAULT_PROVIDER;
}

export function setStoredProvider(p: OlliProviderId) {
  try {
    localStorage.setItem(K.provider, p);
  } catch {
    /* ignore */
  }
}

export function getStoredTheme(): OlliThemeId {
  try {
    const v = localStorage.getItem(K.theme) as OlliThemeId | null;
    if (v === "peach" || v === "midnight" || v === "cloud" || v === "moss") return v;
  } catch {
    /* ignore */
  }
  return DEFAULT_THEME;
}

export function setStoredTheme(t: OlliThemeId) {
  try {
    localStorage.setItem(K.theme, t);
  } catch {
    /* ignore */
  }
}

export function getStoredCharacter(): string {
  try {
    const v = localStorage.getItem(K.character);
    if (v && v.length > 0 && v.length < 64) return v;
  } catch {
    /* ignore */
  }
  return DEFAULT_CHARACTER;
}

export function setStoredCharacter(id: string) {
  try {
    localStorage.setItem(K.character, id);
  } catch {
    /* ignore */
  }
}

export function getStoredDragEnabled(): boolean {
  try {
    const v = localStorage.getItem(K.dragEnabled);
    if (v === "0") return false;
    if (v === "1") return true;
  } catch {
    /* ignore */
  }
  return DEFAULT_DRAG_ENABLED;
}

export function setStoredDragEnabled(enabled: boolean) {
  try {
    localStorage.setItem(K.dragEnabled, enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function isOnboardingDone(): boolean {
  try {
    return localStorage.getItem(K.onboarding) === "1";
  } catch {
    return true;
  }
}

export function setOnboardingDone() {
  try {
    localStorage.setItem(K.onboarding, "1");
  } catch {
    /* ignore */
  }
}

export function providerLabel(p: OlliProviderId): string {
  switch (p) {
    case "claude":
      return "Claude";
    case "gemini":
      return "Gemini";
    case "copilot":
      return "Copilot";
    case "codex-app":
      return "Codex app server";
    default:
      return "Codex";
  }
}

export function getStoredCodexAppServerUrl(): string {
  try {
    const v = localStorage.getItem(K.codexAppServerUrl)?.trim();
    if (!v) return DEFAULT_CODEX_APP_SERVER_URL;
    if (v.startsWith("ws://") || v.startsWith("wss://")) return v;
    return v.includes("://") ? v : `ws://${v}`;
  } catch {
    /* ignore */
  }
  return DEFAULT_CODEX_APP_SERVER_URL;
}

export function setStoredCodexAppServerUrl(url: string) {
  try {
    localStorage.setItem(K.codexAppServerUrl, url.trim());
  } catch {
    /* ignore */
  }
}

export function getStoredCodexAppServerModel(): string {
  try {
    const v = localStorage.getItem(K.codexAppServerModel);
    if (v && v.length > 0 && v.length < 120) return v;
  } catch {
    /* ignore */
  }
  return DEFAULT_CODEX_APP_SERVER_MODEL;
}

export function setStoredCodexAppServerModel(model: string) {
  try {
    localStorage.setItem(K.codexAppServerModel, model.trim());
  } catch {
    /* ignore */
  }
}

export function getStoredCodexAppServerCwd(): string {
  try {
    const v = localStorage.getItem(K.codexAppServerCwd);
    if (v && v.length > 0 && v.length < 4096) return v;
  } catch {
    /* ignore */
  }
  return "";
}

export function setStoredCodexAppServerCwd(cwd: string) {
  try {
    localStorage.setItem(K.codexAppServerCwd, cwd.trim());
  } catch {
    /* ignore */
  }
}
