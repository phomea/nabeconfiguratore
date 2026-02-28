export type LightingPreset = "none" | "studio" | "daylight" | "nightlight";

/** Presets that disable interaction (view-only modes) */
export const VIEW_ONLY_PRESETS: LightingPreset[] = ["daylight", "nightlight"];

/** Check if a lighting preset is view-only (no interaction allowed) */
export const isViewOnly = (preset: LightingPreset): boolean =>
  VIEW_ONLY_PRESETS.includes(preset);
