import { Check, Monitor, Moon, Sun } from "lucide-react";
import { Segmented } from "@/components/ui";
import useTheme from "@/hooks/useTheme";
import cn from "@/utils/cn";
import "./ThemeSettings.css";

const MODE_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Theme picker: palette and mode are chosen separately. Only palettes and modes enabled in src/themes/index.js show up. */
export default function ThemeSettings() {
  const { preference, palettes, modes, setPalette, setMode } = useTheme();
  return (
    <div className="theme-settings">
      <div>
        <h4 className="theme-settings__label">Palette</h4>
        <div className="theme-settings__grid" role="radiogroup" aria-label="Palette">
          {palettes.map((p) => {
            const selected = p.id === preference.palette;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={selected} className={cn("theme-card", selected && "is-selected")} onClick={() => setPalette(p.id)}>
                <span className="theme-card__preview" aria-hidden="true">
                  {["light", "dark"].filter((m) => p.modes[m]).map((m) => (
                    // the preview uses the palette's real tokens: data-theme + data-mode switch them for this element only
                    <span key={m} className="theme-swatch" data-theme={p.id} data-mode={m}>
                      <span className="theme-swatch__card">
                        <span className="theme-swatch__line" />
                        <span className="theme-swatch__line is-short" />
                        <span className="theme-swatch__button" />
                      </span>
                    </span>
                  ))}
                </span>
                <span className="theme-card__text">
                  <span className="theme-card__name">{p.name}{selected && <Check size={13} aria-hidden="true" />}</span>
                  <span className="theme-card__desc">{p.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h4 className="theme-settings__label">Mode</h4>
        <Segmented label="Mode" options={MODE_OPTIONS.filter((o) => modes.includes(o.value))} value={preference.mode} onChange={setMode} />
        <p className="theme-settings__hint">System follows your Mac: light in the day, dark at night if you set it so.</p>
      </div>
    </div>
  );
}
