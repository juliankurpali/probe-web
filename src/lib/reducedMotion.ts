export type MotionSetting = "system" | "reduced" | "full";
export type MotionEffective = "reduced" | "full";

export function systemPrefersReduced(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function effectiveMotion(setting: MotionSetting): MotionEffective {
  if (setting === "reduced") return "reduced";
  if (setting === "full") return "full";
  return systemPrefersReduced() ? "reduced" : "full";
}

export function applyMotionAttr(setting: MotionSetting): void {
  document.documentElement.dataset.motion = effectiveMotion(setting);
}
