import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./ThemeContext";
import { applyTheme, enabledThemes, modesFor, resolveTheme, validatePreference } from "@/services/themeService";
import { readThemePreference, writeThemePreference } from "@/utils/theme-storage";

const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

export default function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => validatePreference(readThemePreference()));
  const [systemDark, setSystemDark] = useState(() => systemQuery().matches);

  useEffect(() => {
    const query = systemQuery();
    const onChange = (e) => setSystemDark(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const resolved = useMemo(() => resolveTheme(preference, systemDark), [preference, systemDark]);

  useEffect(() => {
    applyTheme(resolved);
  }, [resolved]);

  const update = useCallback((patch) => {
    setPreference((current) => {
      const next = validatePreference({ ...current, ...patch });
      writeThemePreference(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      preference, // what the user picked: { palette, mode: light | dark | system }
      resolved, // what is on screen: { palette, mode: light | dark }
      palettes: enabledThemes(),
      modes: modesFor(preference.palette),
      setPalette: (palette) => update({ palette }),
      setMode: (mode) => update({ mode }),
      toggleMode: () => update({ mode: resolved.mode === "dark" ? "light" : "dark" }),
    }),
    [preference, resolved, update],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
