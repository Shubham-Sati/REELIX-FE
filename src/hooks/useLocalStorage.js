import { useCallback, useState } from "react";

/** useState that is remembered in this browser. Only for small view choices (for example: is the sidebar collapsed). */
export default function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  const set = useCallback((next) => {
    setValue((current) => {
      const resolved = typeof next === "function" ? next(current) : next;
      try { localStorage.setItem(key, JSON.stringify(resolved)); } catch { /* still works for this visit */ }
      return resolved;
    });
  }, [key]);
  return [value, set];
}
