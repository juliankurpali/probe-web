export type ThemeSetting = "system" | "light" | "dark";

export function systemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function effectiveTheme(setting: ThemeSetting): "light" | "dark" {
  if (setting === "light" || setting === "dark") return setting;
  return systemPrefersDark() ? "dark" : "light";
}

export function applyThemeAttr(setting: ThemeSetting): void {
  document.documentElement.dataset.theme = effectiveTheme(setting);
}
