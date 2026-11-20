// Theme rules: validate a saved preference against the registry, resolve "system", apply to <html>.
import { themes, DEFAULT_PREFERENCE } from "@/themes";

const usable = (t) => t.enabled && (t.modes.light || t.modes.dark);

export const enabledThemes = () => themes.filter(usable);

/** Modes a palette offers in the picker. "system" needs both light and dark. */
export function modesFor(paletteId) {
  const t = themes.find((x) => x.id === paletteId);
  if (!t) return [];
  return [t.modes.light && "light", t.modes.dark && "dark", t.modes.light && t.modes.dark && "system"].filter(Boolean);
}

/** Always returns a preference that exists and is enabled (falls back to the default, then to the first enabled palette). */
export function validatePreference(pref) {
  const list = enabledThemes();
  const palette = list.find((t) => t.id === pref?.palette) || list.find((t) => t.id === DEFAULT_PREFERENCE.palette) || list[0];
  if (!palette) return { ...DEFAULT_PREFERENCE };
  const allowed = modesFor(palette.id);
  const mode = allowed.includes(pref?.mode) ? pref.mode : allowed.includes(DEFAULT_PREFERENCE.mode) ? DEFAULT_PREFERENCE.mode : allowed[0];
  return { palette: palette.id, mode };
}

/** The palette + real mode (light or dark) to show right now. */
export function resolveTheme(pref, systemDark) {
  const valid = validatePreference(pref);
  const t = themes.find((x) => x.id === valid.palette);
  let mode = valid.mode === "system" ? (systemDark ? "dark" : "light") : valid.mode;
  if (t && !t.modes[mode]) mode = mode === "dark" ? "light" : "dark";
  return { palette: valid.palette, mode };
}

export function applyTheme({ palette, mode }) {
  const el = document.documentElement;
  el.setAttribute("data-theme", palette);
  el.setAttribute("data-mode", mode);
  el.style.colorScheme = mode;
}
