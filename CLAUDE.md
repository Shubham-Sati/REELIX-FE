# FE-Reelix rules

FE-Reelix is the viewer for REELIX. It shows every video, the files each pipeline step made, and the experiments.
It only READS the REELIX folder. It never writes, moves or deletes anything there.

## 1. Folder structure (keep it exactly like this)
```
FE-Reelix/
  index.html  vite.config.js  eslint.config.js  package.json  CLAUDE.md  README.md
  public/                 static files (favicon)
  server/                 the local read-only API (runs inside Vite, no separate backend)
  scripts/                project checks (check-colors.mjs)
  src/
    main.jsx  App.jsx     entry and routes
    api/                  fetch calls to the local API, one file per resource
    assets/               images and fonts imported by code
    components/
      ui/                 SHARED components (Button, Card, Table, Tabs, CopyText, DatePicker, MediaGrid ...)
      layout/             app frame: AppShell, Sidebar, Topbar, PageHeader, Logo
      settings/           ThemeSettings, ThemeToggle
      library/            feature components built from ui/ (VideoCard, StoryCard, PipelineView ...)
    context/              React context (theme)
    data/                 static lists: looks, nav, pipeline step icons
    hooks/                reusable hooks (useTheme, useLibrary, useCopy, useInView ...)
    pages/                one file per route; a page only arranges components
    redux/                store and slices (library data, filters)
    services/             pure logic with no React (filtering, totals, theme rules)
    styles/               base.css: sizes, spacing, type
    themes/               theme registry + tokens/<palette>-<mode>.css
    utils/                small helpers (format, cn, theme-storage)
```
- A new file goes in the folder that matches what it is. Do not add new top-level folders in src/.
- Import with the `@/` alias (`@/components/ui`), not long `../../` paths.
- JavaScript + JSX only (no TypeScript). One component per file, file name = component name.

## 2. Shared components first (the most important rule)
- Pages and feature components are built ONLY from `@/components/ui`. Never write a raw `<button>`, `<table>`, `<select>`,
  `<input>`, tab bar, card box, badge, copy-to-clipboard, calendar, lightbox or media grid outside `components/ui`.
- If something is needed in two places, or might be, it becomes a ui component. If a ui component almost fits, add a prop
  to it. Do not copy it and change the copy.
- One change in a ui component must change every screen. So: no per-page restyling of ui components
  (no `.my-page .ui-btn { ... }` overrides for looks; layout position like margin is fine).
- Every ui component is exported from `src/components/ui/index.js` and has a one-line comment saying what it is for.
- What exists today: AudioList, AudioPlayer, Badge, BarList, Button, Calendar, Card, CodeBlock, Collapsible, CopyButton,
  CopyText (cut-off text + copy button), DatePicker, EmptyState, IconButton, KeyValue, Lightbox, LoopVideo, Markdown,
  MediaGrid (pictures and clips), PhoneFrame, Reveal, ScoreBadge, SearchInput, Segmented, Select, Skeleton, StatTile,
  Table, Tabs, VideoPlayer. Check this list before making anything new.

## 3. Theme (dark + light, 3 palettes)
Follows extensible-multitheme-architecture.md.
- Palette (graphite, midnight, emerald) and mode (light, dark, system) are separate settings. `<html data-theme data-mode>`.
- Components use ONLY the semantic tokens: `--background --foreground --surface --surface-foreground --surface-elevated
  --surface-elevated-foreground --primary --primary-foreground --primary-hover --secondary --secondary-foreground --muted
  --muted-foreground --border --input --ring --success --success-foreground --warning --warning-foreground --destructive
  --destructive-foreground`, plus the derived ones in `themes/theme.css` (`--primary-soft`, `--hover`, `--shadow-md`,
  `--scrim`, `--chart-1` ...).
- NO colour values (hex, rgb, hsl, colour names) anywhere outside `src/themes/`. `npm run lint` runs
  `scripts/check-colors.mjs` and fails if one appears.
- `--primary` is for actions and selection. Status uses `--success / --warning / --destructive`, always with an icon or a
  word (never colour alone). Charts use `--chart-*`.
- Add a palette: write `themes/tokens/<id>-light.css` and `<id>-dark.css` with all 22 tokens, import them in
  `themes/theme.css`, add one entry to `themes/index.js`. No component changes.
- Hide a palette or mode: set `enabled: false` or `modes.dark: false` in `themes/index.js`. A saved choice that is no
  longer valid falls back by itself (`services/themeService.js`).
- The inline script in `index.html` sets the theme before React loads (no flash). Keep its storage key the same as
  `STORAGE_KEY` in `themes/index.js`.
- Check every new screen in light AND dark before calling it done.

## 4. Size and spacing (small and dense)
- Base text is 13px. Use only the tokens in `styles/base.css`: `--text-2xs..--text-2xl`, `--sp-1..--sp-8`,
  `--radius-sm..--radius-xl`, `--control-h` (28px controls). No new one-off px sizes for text, padding or gaps.
- Cards: 12px padding. Table rows: about 30px. Page gaps: 12-16px. Headings: h1 20px, h2 16px, h3 14px.
- Only the landing page (`pages/Home`) may use big type and big spacing.

## 5. Data
- All data comes from the local API in `server/` (`/api/...` for JSON, `/media/...` for files). Components never read
  files or call `fetch` themselves: `api/` -> thunks in `redux/` -> hooks in `hooks/useLibrary.js` -> components.
- Redux holds server data and filters. Theme lives in context. Small UI state (open, hover, active tab) stays in the
  component; tabs that should survive a reload go in the URL (`?tab=`).
- The API is read-only (GET and HEAD only) and must never serve a path outside REELIX/videos or REELIX/docs/experiments.
- The step-by-step view mirrors `REELIX/cli/pipeline.mjs`. When the pipeline gets a new step, add it in
  `server/steps.js` in the same place in the order; it returns "blocks" (kv, table, images, videos, audio, markdown, code,
  log, note) and `components/library/StepBlocks.jsx` draws each block with a shared component.
- Numbers, dates, sizes and scores are formatted only through `utils/format.js`.

## 6. Pages
- Home (`/`) is the animated landing page, outside the app shell.
- Library (`/library?tab=videos|stories|experiments`) is the tabbed page: tab bar first, then that tab's content.
- A video (`/library/:id`) shows the player and the tabs Step by step, All pictures, Notes.
- Animations use CSS only, stay subtle inside the app, and must respect `prefers-reduced-motion`.

## 7. Before saying a change is done
1. `npm run lint` (ESLint + colour check) passes.
2. `npm run build` passes.
3. The changed screen was opened in the browser in light and dark mode.

## 8. Other
- Simple English in UI text and comments.
- No new dependency without a clear need (today: react, react-router, redux toolkit, lucide-react, marked).
- Commits are made by the user. Never push.
