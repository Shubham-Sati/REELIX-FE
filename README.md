# FE-Reelix

A local viewer and start button for [REELIX](../REELIX). See every video and Short, and everything each pipeline step
made (script, storyboard, pictures, voice, music, clips, review, thumbnail) without opening the repo. You can also start a
new Short or video from here.

## Start
```bash
npm install
npm run dev
```
Then open http://localhost:5183. One command starts everything: the pages and the small read-only API that reads
`../REELIX/videos` and `../REELIX/docs/experiments`.

REELIX somewhere else?
```bash
REELIX_ROOT=/path/to/REELIX npm run dev
```

## Make a video from the UI
1. Press **Create short** or **Create video** (Library, or the Home page).
2. Write a title and a description, and pick the length: a Short 30, 60, 90 or 120 seconds; a video about 2.5, 5 or 10
   minutes, or your own number of minutes (1.5 to 12).
3. Pick the style and the look in the tree. The chosen path lights up and that look's sample plays in colour.
4. Press **Start**. A panel shows the percent done, the time left and the step running now.

- It runs the same command as the terminal (`reelix <title> --about ... --yes`), so the result is the same.
- One video at a time. The run keeps going if you close the tab, and the Mac is kept awake until it ends.
- **Stop** ends it; **Resume** carries on from the next unfinished step. Both are in the progress window and on the
  video's own page.
- Click the video while it is being made to see its working status: percent, time left, and every step with its own bar.
  Click a step for what it does, how long it took and its files.
- The status is saved on disk, so it is still there after you close the tab or restart `npm run dev`.
- **Ideas** tab: every saved idea from `reelix viral-ideas`. **Create this** opens the same window with the title and
  description already filled in.

## Pages
| Page | What it shows |
|---|---|
| Home `/` | Animated landing page: your latest videos, and the look tree playing through every kind of video |
| Library `/library` | Tabs: **Shorts / Reels** and **Videos** (each its own page: grid or table, search, filters), **Ideas** (saved ideas, start one), **Experiments** |
| Video `/library/<id>` | Player + **Step by step** (all 22 pipeline steps in order), **Story** (hook, lines and storyboard pictures, scene by scene), **All pictures**, **Notes** |
| Analytics `/analytics` | 12 Chart.js charts in an even grid (score before and after fixes, problems found, time to make, hook score, script length, file size, by look, per day, time per step, ideas) plus a table of every number. Each chart can switch type, show a table, open larger and download as PNG, PDF or CSV. Point at a video in one chart and it lights up in all of them; click to keep it lit |
| Experiment `/experiments/<id>` | STATS.md with its pictures and videos |
| Settings `/settings` | Theme: 3 palettes, light / dark / system |

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Start on port 5183 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the build (the API works here too) |
| `npm run lint` | ESLint + check that no colour is hardcoded outside `src/themes` |

## How it is built
- Vite + React (JavaScript), react-router, Redux Toolkit, plain CSS with theme tokens.
- `server/` is a Vite plugin: `/api/*` returns JSON, `/media/*` streams pictures, audio and video (seeking works).
  It only reads, except `server/runs.js`, which starts and stops a `reelix` run. `server/steps.js` lists the pipeline
  steps in the same order as `REELIX/cli/pipeline.mjs`.
- `src/components/ui` holds every shared component. Pages are built only from those.
- Themes: `src/themes` (registry + token files). See CLAUDE.md for how to add or hide a palette.

Rules for working on this project are in [CLAUDE.md](CLAUDE.md).
