# FE-Reelix rules

FE-Reelix is the viewer and start button for REELIX. It shows every video, the files each pipeline step made, and the
experiments, and it can start a video with the same command the terminal uses.
It never writes, moves or deletes anything in the REELIX folder itself. The one thing it may do besides reading is
start, continue or stop a `reelix` run (section 5b), plus the character photos the run asks for (section 5c), plus picking which picture try a shot uses (section 5d), plus the published mark and file copies in the REELIX database, `REELIX/library/reelix.db` (section 5e), plus the channels
(`REELIX/channels/<id>/channel.json` and its logo, section 5g).

## 1. Folder structure (keep it exactly like this)
```
FE-Reelix/
  index.html  vite.config.js  eslint.config.js  package.json  CLAUDE.md  README.md
  public/                 static files (favicon)
  server/                 the local API (runs inside Vite, no separate backend): read-only, plus runs.js to start a video
  .runs/                  (not in git) state + log of the run started from the UI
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
      create/             making a video: CreateDialog, LookTree, LookTreeDemo, RunDialog, RunStatus, RunControls, RunPill
    context/              React context (theme)
    data/                 static lists: looks, nav, pipeline step icons
    hooks/                reusable hooks (useTheme, useLibrary, useCopy, useInView ...)
    pages/                one file per route; a page only arranges components
    redux/                store and slices (library data, filters, studio = making a video)
    services/             pure logic with no React (filtering, totals, theme rules, look tree rules)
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
- New behaviour goes INTO the existing shared component as a prop that is off by default (for example `Card` got
  `collapsible` and `maxHeight`, `Tabs` got `sticky`, `BarList` got `mark`, `Select` got `multiple` (checkbox list),
  `Table` got `pageSize` and `fixed`, `Select` got `flip` (opens upward near the bottom of a dialog), `Menu` got `trigger`, item
  `media` / `hint` / `checked` and `{ divider: true }`). Make a new component only when the thing
  really is a different thing. After changing a shared component, check every place that uses it (`grep -rn "<Name"
  src`) still looks and works the same: with the new prop left out, its markup must not change.
- What exists today: AudioList, AudioPlayer, Avatar (round channel logo, or the first letters of the name), Badge, BarList, Button, Calendar, Card, Chart (one Chart.js chart), ChartCard
  (a chart in a card: type switch, legend, table view, open larger, download), ChartGroup (links the charts inside it),
  ChartLegend, CodeBlock, Collapsible, ColumnChart, CopyButton,
  CopyText (cut-off text + copy button), DatePicker, EmptyState, IconButton, KeyValue, Lightbox, LoopVideo, Markdown,
  MediaGrid (pictures and clips; optional groupBy + groupLabel split it into titled sections, used per folder on experiment pages), Menu (a button with a list of actions), Modal, Pagination, PhoneFrame, ProgressBar, Reveal, ScoreBadge, SearchInput, Segmented, Select,
  Skeleton, Spinner, StatTile, FileDrop (drop zone + choose button, several files at once), ThumbList (picture tiles: drag to
  reorder, × to remove), Thumb (one clickable picture tile: green border when selected, corner mark), StepDots (pipeline steps as dots), StepProgress (steps as a list with a bar each, click
  for details), Steps (form steps), Table, Tabs, TextField, VideoPlayer.
  Check this list before making anything new.
- Never use the browser's own controls where we have one: no native `<select>`, date input or `alert/confirm`. Select and
  DatePicker are our own, so they look the same in every theme.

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
- The API is read-only (GET and HEAD) except `/api/run` (5b), the published mark (5e), the extras (5f) and the channels (5g). It must never serve a path outside REELIX/videos,
  REELIX/docs/experiments, REELIX/docs/images, REELIX/optimizations, REELIX/clips, the samples in REELIX/library/voices/samples, REELIX/library/voices/narrators,
  REELIX/library/voices/feel (the voice picker's 4 feeling lines per voice) and REELIX/library/music/samples, or a channel logo (`REELIX/channels/<id>/logo.<png|jpg|webp>`).
- The step-by-step view mirrors `REELIX/cli/pipeline.mjs`. When the pipeline gets a new step, add it in
  `server/steps.js` in the same place in the order; it returns "blocks" (kv, table, images, videos, audio, markdown, code,
  log, note) and `components/library/StepBlocks.jsx` draws each block with a shared component.
- Numbers, dates, sizes and scores are formatted only through `utils/format.js`.

## 5b. Making a video from the UI (the only non-read-only part)
- `server/runs.js` starts `node REELIX/cli/reelix.mjs <title> --about --format --style --look [--length] [--captions] [--channel] --yes`: exactly what the
  terminal does. Never call the pipeline tools or models directly, and never change REELIX files from here.
- Arguments are passed to node as a list. Never build a shell command string from user text.
- One run at a time: starting is refused while a run is alive, whether it was started here or in a terminal.
- The run is detached (it survives closing the tab or `npm run dev`) and wrapped in `caffeinate` so the Mac stays awake.
- POST is accepted only from this app's own pages (local host, same origin, JSON body). Keep `trustedPost` in place.
- Everything is validated on the server again (title, description, format, style, look not "planned", name not taken).
- The look tree is read from `REELIX/config/looks.json` and `formats.json` (`/api/create-options`), so a new look or a
  look that stops being "planned" shows up with no frontend change. Do not hardcode the tree in the frontend.
- `LookTree` is one component used twice: in the Create dialog (click to choose) and on the Home page (`LookTreeDemo`
  plays it by itself). Faded = not chosen, coloured = on the chosen path, sample in colour = the path is complete.
- The working status (`RunStatus`) is one component shown in two places: the progress dialog and the top of that video's
  own page. It lists every step like the terminal panel (bar, percent, time) and opens details on click. `RunControls`
  (Stop, Resume) is also shared by both. Do not build a second progress view.
- The status must survive a restart: it is rebuilt from `.runs/current.json`, the run's log and the video folder on every
  request. Never keep run state only in server memory or only in the browser.
- Per-step percent and time come from the pipeline's own log lines plus the `EST` table in `server/runs.js` (the same
  numbers as `est` in `REELIX/cli/pipeline.mjs`): keep the two in step.
- A run started in a terminal has no app log: `terminalLog()` in `server/runs.js` finds its running step from the video folder
  (the last step log that exists, unless that step's `out` file is there) using `PIPE_OUT`, the same `out` files as
  `REELIX/cli/pipeline.mjs`: keep the two in step. Its panel says to stop it in the terminal (no Stop button).
- Stop ends the run (it is not a freeze): the step that was running starts again on Resume, finished steps are kept.
- Dialogs close with Esc, the X or a click outside. A form dialog keeps what was typed as a draft (studio slice).
- Ideas (`/api/ideas`, `server/ideas.js`) are read from `REELIX/ideas/*.json` with the same rules as
  `REELIX/cli/list-ideas.mjs`. "Create this" opens the normal Create dialog with step 1 filled in and passes the idea's
  own `name`, so REELIX sees that idea as made. The UI does not write the pick into idea-scout's memory (no REELIX writes).
- Idea tags and delete (17 Dec 2026, the user approved the look from a preview picture): each idea carries `tags` (ids from
  `REELIX/config/idea-tags.json`, the fixed list); the Ideas tab has a tag row (a `Segmented`, counts inside the chosen tab) and
  each card shows its tags and a Delete button. Delete (`POST /api/ideas/:name/delete`) only adds the name to
  `REELIX/ideas/deleted.json`; the idea stays in its list file and `reelix list-ideas` skips it too.
- "Your ideas" (Ideas tab, 14 Dec 2026): idea lists the user gave carry list-level `"source": "user"` in their
  `ideas/*.json`; that tab shows only those not made yet (15 Dec 2026: a made one moves to Made), one heading per list `topic`, lists in
  file-name order.
- Finished (15 Dec 2026): a video, an idea's video and a run count as finished only when the folder has final.mp4 AND
  lessons.md (the last step), the same rule as REELIX `cli/reelix.mjs`; final.mp4 alone appears at the render step.
  A terminal run that waits shows why (`logWait()` in `server/runs.js`: a usage limit, or no internet and when it retries).
- An idea counts as made when a finished video has its name, OR is about the same story under another name (shared-word
  match in `sameStory`, `server/ideas.js`). Because that match is a guess, the card must always list the video it found.
- A made idea stays in the Made list and keeps a "Create again" button. The new video gets the next free name
  (`freeName`: name-2, name-3 ...), so nothing is replaced and the idea lists every video made from it.
- Length: the Create dialog offers the lengths REELIX lists (`/api/create-options` -> `formats.<format>.lengths`, from
  `REELIX/config/formats.json`): a Short 30 / 60 / 90 / 120 seconds (no custom), a video about 2.5 / 5 / 10 minutes or a
  custom number of minutes. Do not hardcode the lengths in the frontend. The server sends `--length <preset>` or
  `--length <seconds>s` and checks it again. The time shown ("takes about ...") comes from `services/estimateService.js`;
  its numbers are fitted to real runs (8 Dec 2026, REELIX/docs/experiments/2026-12-08-create-estimates: work minutes from
  `.runs` logs, usage-limit waits left out). A length longer than the longest real run of that look and format (`measured`)
  must say it is an estimate. Re-fit with that folder's scripts when new kinds of runs exist.
- Voice step (22 Dec 2026, the user picked Option A of REELIX docs/experiments/2026-12-22-voice-picker-ui): `create/VoicePicker.jsx`
  = engine tabs, then every voice of that engine (`/api/create-options` voices[].narrators: Qwen narrators or Kokoro voices, each
  with `feel` = 4 mp3 urls), filters, Auto first, voices that fit the channel's market first. Play = the 4 lines in a row; the sticky
  "Now playing" panel lights up the line being spoken and plays one line on click. The pick goes as `--narrator <id>`.
- Captions: step 1 of the Create dialog has a Captions Off / On `Segmented` row, **Off by default** (REELIX's default).
  On sends `captions: true`; the server adds `--captions` to the reelix command only for exactly `true`.
- Never start a real run to test a UI change: it takes 30 minutes to hours and uses the models. Test against a stub
  (`REELIX_ROOT=<folder with a fake cli/reelix.mjs> FE_REELIX_RUNS=<temp folder> npx vite --port 5190`).

- Clips are for videos only (15 Dec 2026, the user): the Clips row shows only when the format is Video; a Short's page has no Cut clips button and no Clips tab (an older clip set still shows). The pipeline steps "kit" (thumbnail choices) and "dub" (Hindi audio version) are mirrored in server/steps.js, server/runs.js PIPE_OUT / EST and src/data/pipeline.js.
- Clips switch (15 Dec 2026): the create dialog's Clips row is Off by default, like Captions. On shows "How many clips" (default 3, at most what the chosen length allows: `clipRules` in the create options, from REELIX config/clips.json). The server checks the number again and adds `--clips N` only when it is 1 or more. The pipeline's "clips" step shows in the step list only for videos made with clips on.

## 5c. Character photos (1 Dec 2026)
- A run started here gets `REELIX_ASK_PHOTOS=1`, so REELIX's "photos" step (after the storyboard check, before the heroes)
  waits for real photos of each character. It writes `<video>/characters/photo-request.json`; `/api/run` then carries
  `photos` (characters, kind, species, uploads so far) and `waiting: { until, photos: true }`.
- `create/PhotoRequest.jsx` (inside `RunStatus`) shows one card per character: pick up to 6 photos at once (`FileDrop`),
  drag to reorder (photo 1 = main), × to remove (`ThumbList`), Continue, or Skip when nothing was given.
- `server/photos.js` is the ONLY other place that writes into REELIX: `characters/upload/<name>-1..6.<ext>` and
  `characters/photo-answer.json`, only for the running video and only while its request is open. Uploads travel as base64
  JSON (`trustedPost` stays); 15 MB per photo; jpg, png, webp, heic.
- 5 minutes with no change from the user and the run carries on by itself (every upload, removal or reorder restarts the
  5 minutes). Characters without photos get the normal photo search; people without photos are drawn from words.

## 5d. Picture tries (6 Dec 2026)
- `server/tries.js` lists every shot picture (`assets/images/s<scene>_<shot>[-try<N>].png`) and hero picture
  (`characters/<name>-hero[-try<N>].png`) with all its tries, oldest first, fault counts from `assets/shot-tries.json` /
  `hero-tries.json`. The used picture is matched to its try by its bytes. `components/library/TriesTimeline.jsx` draws them:
  try 1 -> try 2 -> try 3, the used one with a green border, "used", and "first try" / "best of N" / "picked by you".
- Shown in the steps "Check animal heroes" and "Check vs characters" (block type `tries`, redrawn pictures only) and on the
  All pictures tab (`PictureTries`: heroes, then shots with Redrawn only / All).
- "Use this" (`POST /api/videos/:id/pick`, `trustedPost`) copies a try over the used picture. It shows (and the server allows it) only while the picture can still change the video: never once final.mp4 exists, a shot only until its clip is made, a hero only until the shot pictures are drawn. The picture it replaces is
  saved as a new try first, so nothing is lost; the shot's `_fg.png` layer is removed; the pick is logged in
  `assets/picked.json`. If the shot's clip was already made from the old picture, the UI says it must be made again.

## 5e. The REELIX database and the published mark (15 Dec 2026)
- `server/db.js` loads `REELIX/cli/db.mjs` (the database is `REELIX/library/reelix.db`). `readText` / `readJson` in `server/fsx.js` read
  text files of videos, ideas, experiments and optimizations through it: the database copy is used when it has the file's size and
  change time, else the file is read and the copy renewed. So every answer is what is on disk. No database (`REELIX_DB=0`, a stub
  root without `cli/db.mjs`): the files are read, as before. Never read these files with `fs` directly in new server code.
- After changing anything in `server/`, run `REELIX/docs/experiments/2026-12-15-reelix-database/scripts/api-compare.mjs` twice
  (once with `REELIX_DB=0`) and compare: the answers must be the same.
- `server/publish.js` is the only place that writes to the database on a click: `POST /api/videos/:id/publish`
  (`trustedPost`; only a finished video; platforms youtube / instagram / facebook, an optional link). It changes no file in REELIX.
  Every video answer carries `channel` and `publish: { published, at, platforms, link, note }`; the detail also `cache` and `usage`.
- UI: `PublishButton` on the video page (Mark as published, or "Published <date>" with undo), a Published badge on cards, the table and
  the page header, an "Already published" card on the Upload tab, and the Published filter (All / Not published / Published,
  `filters.published`) in `LibraryToolbar`. Platform names and filter options live in `data/publish.js`.
- Channels: see 5g. Every video answer, idea, analytics row and clip carries its `channel`.

- Published link (15 Dec 2026, the user): a published video with a saved link shows it as a button that opens the link in a new browser tab: `components/library/PublishedLink.jsx` (the shared Button with `href`; only http/https links; draws nothing without a link). Used in the video page header, its "Already published" card, the published dialog and the table's Published column. Not on the grid cards (a card is itself a link).

## 5f. Extras on a finished video: thumbnail choices, Hindi version, clips (15 Dec 2026)
- `server/extras.js` starts three REELIX commands, detached, like 5b (REELIX writes every file itself): `tools/upload_kit.py` (kind
  "thumbs"), `cli/dub.mjs` ("dub"), `cli/clips.mjs cut` ("clips"). One extra job at a time, and none while a video is being made.
  Its note is `.runs/extra.json` + one log per job. `POST /api/extras` (+ `/stop`, `/clear`), `GET /api/extras`.
- `POST /api/videos/:id/thumbnail { use }` runs `upload_kit.py --use N` (0 = the original). `GET /api/clips` lists `REELIX/clips`;
  `GET /api/clips/check?video=|url=` says how many clips a source can give (a link is reduced to its 11-letter id first).
  `/media/clips/:job/<file>` serves the clips. The video answer carries `kit: { thumbs, dubs }`.
- UI (shared components only): `components/extras/` has `CutClips` (the dialog: number box checked against the video, link box on the
  Clips page), `ClipSet`, `ExtraStatus` (progress with Stop), `UploadKit` (Upload tab: Thumbnail choices + Hindi version).
  `ClipSet` shows a job's clips as small poster tiles; a click opens the clip large (player, facts, text to copy, downloads).
  Page `/clips` (sidebar "Clips") shows only clips cut from YouTube links (totals, a search, "Clips from a YouTube link"); clips of our
  own videos are on their channel's Clips tab (19 Dec 2026). Both are `components/extras/ClipsView.jsx` (`source="youtube"` or
  `source="local" channelId`). A video page has a "Cut clips" button and a "Clips" tab with its own clips.
  State: `redux/extrasSlice.js`, `hooks/useExtras.js`, `api/extras.js`.

## 5g. Channels (19 Dec 2026, major improvement 2; the user approved the look from preview pictures)
- A channel is `REELIX/channels/<id>/channel.json` + `logo.<png|jpg|webp>` (REELIX `cli/channels.mjs` checks and writes them; the
  server loads that module in `server/channels.js`, never its own copy of the rules). The database `channels` table is a copy
  (`syncChannels` after every save or delete). A video's channel is its brief.json `channel`; no field = "default".
- A channel keeps: name, logo, niche, niche search words, language, audience, tone, hook style, ending style, style, look, voice,
  music mood. It never keeps format, length, music on/off or captions (the user, 19 Dec 2026): every channel makes Shorts and videos,
  and those are picked in the Create dialog each time.
- Music mood (the user, 19 Dec 2026): a `Select` of `REELIX/config/music-moods.json` (`/api/create-options` -> `musicMoods`) with an
  `AudioPlayer` for the picked mood's sample (`/media/music/<id>.mp3`, made by REELIX `tools/music_samples.py`). "Fits each story" = none.
- `POST /api/channels` (new), `/api/channels/:id` (edit), `/api/channels/:id/delete` (`trustedPost`, 3 MB body: the logo travels as a
  data URL, PNG / JPG / WebP up to 2 MB). Delete only marks `deleted` in channel.json; Default and a channel with videos are refused,
  and so is the channel of a run that is starting or running (409). `GET /api/channels` lists them with counts and the logo URL.
- UI: `ChannelSwitcher` is the first crumb of the top bar (logo + name, menu of channels, New channel, Manage channels); picking a
  channel there goes to that channel's page on the same tab. `/channels` page (`ChannelCard`s: Open goes to the channel's page; `ChannelForm`
  in three steps, `?new=1` and `?edit=<id>` open it; `DeleteChannelDialog`). The open channel is `redux/channelSlice.js` (kept in
  localStorage `fe-reelix.channel`; an unknown one falls back to Default); a URL that names a channel opens it (`useChannelFromUrl`).
- Navigation (19 Dec 2026, the user approved it from preview pictures): Shorts / Reels, Videos, Ideas, Analytics and the channel's own
  Clips are TABS of the channel's page (`/channels/:channelId?tab=`, see 6), never sidebar links. The sidebar is Home, Channels, Clips
  (YouTube links), Experiments, Optimizations, Settings (`data/nav.js NAV`). Links are made only with `channelPath(id, tab)` and
  `videoPath(video)` (`services/channelService.js`); never write `/channels/...` by hand.
- Lists per channel: the tabs show only the open channel (the selectors in `librarySlice` / `extrasSlice` filter; `selectAllVideos`,
  `selectAllStats`, `useClips({ all })` do not). Home shows everything. Optimizations are about the pipeline: the same in every channel.
- Experiments (`/experiments`, sidebar) are common to all channels unless their folder has `meta.json` `{ "channel": "<id>" }`
  (REELIX rule, the user 19 Dec 2026): the list's "For" column shows "All channels" or the channel's name, and the "For" filter
  (`filters.expChannel`: all / common / a channel id) picks them. The API carries it as the experiment's `channel` (null = common).
- Create dialog: in a channel of its own the title says "for <name>", its style, look and voice are filled in (all can be changed),
  and the run gets `--channel <id>` (`server/runs.js`). Find ideas: searches the channel's niche words and saves the list into it.

## 6. Pages
- Home (`/`) is the animated landing page, outside the app shell.
- Analytics never mixes Shorts and long videos: the filter row on top picks one kind (`?show=videos`, Shorts by
  default), then a look, then a checkbox list of the videos themselves (`Select multiple`). Tiles, charts and the table
  all show only what is ticked. Averages of times use clean runs only, and for Shorts only the 30-second ones.
- The "All the numbers" table is `Table fixed pageSize`: 10 rows a page, one width per column (sized to what the column
  holds; the title takes the rest), one line per row, so nothing moves on sorting or paging.
- Analytics (the channel page's Analytics tab, `components/library/AnalyticsView.jsx`) holds every chart; the other tabs keep only
  the channel's row of headline tiles (hidden on the Analytics tab, which has its own). Numbers come from
  `/api/analytics` (`server/analytics.js`), the chart data from `services/analyticsService.js` (every chart is
  `{ labels, series, links }`). Times come from file times, so say they are approximate and keep stopped or waiting time
  out of averages.
- Charts are drawn with Chart.js, only through the shared `ChartCard` (never a bare canvas or a second chart library on a
  page). Rules, all kept in `services/chartService.js` and `components/ui/Chart*`:
  - Every chart card is the same size (fixed head, plot and foot), so a grid of them is even. Do not give one card its
    own height.
  - Each card lists the chart `types` that make sense for its numbers (bar, hbar, line, area, doughnut, pie, radar); the
    table view is always there, and so are open larger and download (PNG, PDF, CSV; `utils/exportChart.js`, no library).
  - Colours come from the theme tokens at draw time and the chart redraws when the theme changes. One series = one hue
    (`--chart-1`, the theme's primary). Several series or slices = `--chart-c1..c8`, always in that order. The order was
    checked with the dataviz palette validator on every theme's surface (Emerald swaps 1 and 3 to lead with green, also
    checked); never reorder or change single values without running it again. A ring or pie shows at most 8 slices, the
    rest become "Other".
  - A legend whenever there are several series or slices (click an entry to hide it); none for a single series.
  - The mark under the mouse grows, and its name and numbers show in the readout line above the plot. Never a floating
    box over the plot: it hides the marks (a bare `Chart` keeps the Chart.js tooltip; `ChartCard` switches it off).
  - Charts about the same things sit together inside one `ChartGroup` and pass `links` (for each label, the ids it is
    about, for example video ids): pointing at a video lights it up in every chart, a look or a day lights up all its
    videos. A click keeps it lit, and while it is kept pointing changes nothing. A click on another mark picks that one.
    A click anywhere outside a chart's plot (card header, blank space, between cards, empty space inside a chart) or Esc
    lets go; only a chart card's own controls (type switch, legend, open larger, download) keep it (`data-chart-keep`).
  - Chart.js handles mouse events one frame late (it waits for the next animation frame). A test that clicks a chart
    must wait a frame or two before reading the result.
  - Charts about the same videos use the same video order (`inOrder`), so a video sits in the same place in each.
- A channel's page (`/channels/:channelId?tab=shorts|videos|ideas|analytics|clips`, `pages/Channel.jsx`, 19 Dec 2026): header (logo,
  name, niche; Refresh, Edit channel, Create), the channel's tiles, then the tab bar and that tab's content. Shorts / Reels (9:16)
  and Videos (16:9) are separate tabs, never mixed on one page; the Create button follows the tab. `?create=short|video` opens the
  Create dialog on that format's tab. The tab list lives in `data/nav.js` (`CHANNEL_TABS`, `TAB_NAMES`, `tabOfFormat`). The top
  bar's crumbs are channel > tab (> video title on a video page).
- Old links keep working (`pages/OldLink.jsx`): `/library/:id` goes to the video under its channel (query and hash kept),
  `/library?tab=experiments` to `/experiments`, `/library` and `/analytics` to the open channel's tab (other query kept, so the
  Home page's `/library?create=short` still opens Create). Home (`/`) is left as it is (the user) and still uses these old links.
- There is no Stories page. A video's story (hook, lines and storyboard pictures, scene by scene) is the Story tab on
  that video's own page (`components/library/StoryView.jsx`).
- A video (`/channels/:channelId/videos/:id`, under its own channel; a wrong channel in the URL is corrected) shows the player and the
  tabs Step by step, Story, All pictures, Notes; its back button goes to its channel's Shorts or Videos tab. Step by step shows
  only the steps that video follows, numbered 1, 2, 3 ... (`services/pipelineService.js followedSteps`: steps its look
  never uses are left out, never shown greyed). Every step is a collapsible `Card` with a fixed maximum height: long content scrolls inside the card, and at its end
  the page scrolls on. Jumping to a step opens it. While it is being made (or
  after its run stopped or failed) the working status card sits above the tabs, with Stop / Resume.
- Long lists are paged with the shared `Pagination` (a channel's Shorts and Videos tabs, in card view and list view alike).
  Its shape is fixed: `< [...] 4 5 6 [...] >`, the arrows at the two ends, three page numbers in the middle and a "..."
  button for the hidden pages on each side. The page buttons and "Per page" sit in the sticky top row, left of the count; only the
  range ("1-12 of 40") sits at the bottom. The page number goes in the URL (`?page=2`), the per-page size in the store, kept per tab: Shorts 14 (14 / 28 / 56), Videos 8 (8 / 16 / 32) by default; a new search or filter goes back
  to page 1.
- Every box that scrolls by itself (`overflow-y: auto` with a fixed or maximum height) must use `hooks/useScrollHandOff`,
  so that at its end the scroll passes on to the box around it or to the page. The browser's own hand-over fails when
  the content ends on a half pixel (2x screens), and the page then seems stuck. Today: `Card` with `maxHeight`,
  `CodeBlock`, `Table` with `maxHeight`, and the player column on the video page. Dialog bodies do not pass it on.
- Tab bars on a page stay at the top while it scrolls: pass `sticky` to `Tabs`. Anything else that sticks on the same page
  sits under it with `top: calc(var(--topbar-h) + var(--tabs-h))`, never over it.
- Optimizations (`/optimizations`, the user 6 Dec 2026) shows `REELIX/optimizations/<date>-<name>/` (`server/optimizations.js`):
  tiles, a "Next to do" table (idea, next, testing) and a "Done" table (done, rejected), from each folder's `meta.json`.
  `/optimizations/:id` shows where it stands (status, next step, the video its numbers come from, links to its
  experiments, never copies) and the files 1-baseline.md, 2-plan.md, 3-test.md, 4-conclusion.md as tabs (`?tab=`).
  Status words, tones and icons live only in `data/optimizations.js`.
- Animations use CSS only, stay subtle inside the app, and must respect `prefers-reduced-motion`.

## 7. Before saying a change is done
1. `npm run lint` (ESLint + colour check) passes.
2. `npm run build` passes.
3. The changed screen was opened in the browser in light and dark mode.

## 8. Other
- Simple English in UI text and comments.
- No new dependency without a clear need (today: react, react-router, redux toolkit, lucide-react, marked, chart.js).
- Commits are made by the user. Never push.
