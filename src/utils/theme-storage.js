import { STORAGE_KEY } from "@/themes";

/** Saved theme preference, or null. Never throws (private windows can block storage). */
export function readThemePreference() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeThemePreference(preference) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch {
    /* the theme still works for this visit */
  }
}
