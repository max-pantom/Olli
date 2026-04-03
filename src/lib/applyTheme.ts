import type { OlliThemeId } from "./ollieSettings";

/** Sets `data-olli-theme` on `<html>` for CSS variables. */
export function applyTheme(theme: OlliThemeId) {
  document.documentElement.dataset.olliTheme = theme;
}
