// Theme registry: the one place that says which palettes and modes exist.
//  - Add a palette: write tokens/<id>-light.css and tokens/<id>-dark.css (all 22 tokens), import both in theme.css, add an entry here.
//  - Hide a palette: enabled: false. Hide one mode: modes.light / modes.dark = false.
// The picker draws its previews from the real tokens (it sets data-theme/data-mode on the swatch), so no colours are copied here.
export const themes = [
  { id: "graphite", name: "Graphite & Cobalt", description: "Neutral gray with a restrained cobalt accent.", enabled: true, modes: { light: true, dark: true } },
  { id: "midnight", name: "Midnight Navy", description: "Navy surfaces and blue accents.", enabled: true, modes: { light: true, dark: true } },
  { id: "emerald", name: "Steel & Emerald", description: "Steel neutrals with a restrained green accent.", enabled: true, modes: { light: true, dark: true } },
];

export const modes = [
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
  { id: "system", name: "System" },
];

export const DEFAULT_PREFERENCE = { palette: "graphite", mode: "system" };
export const STORAGE_KEY = "fe-reelix.theme"; // also read by the inline script in index.html
