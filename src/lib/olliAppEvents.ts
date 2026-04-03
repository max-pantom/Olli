/**
 * Global shortcuts (plugin) → single main window. CustomEvents keep chat/orb in one webview.
 */
export const OLLI_APP_TOGGLE_CHAT = "olli-app:toggle-chat";
export const OLLI_APP_OPEN_CHAT = "olli-app:open-chat";
export const OLLI_APP_MAIN_SHOW = "olli-app:main-show";
export const OLLI_APP_CLOSE_CHAT = "olli-app:close-chat";
export const OLLI_APP_CORNER_PARKED = "olli-app:corner-parked";
export const OLLI_APP_CORNER_FAILED = "olli-app:corner-failed";

export function dispatchOlliAppEvent(name: string) {
  window.dispatchEvent(new CustomEvent(name));
}
