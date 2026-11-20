# FE-Reelix

A local viewer for [REELIX](../REELIX). See every video and Short, and everything each pipeline step made
(script, storyboard, pictures, voice, music, clips, review, thumbnail) without opening the repo.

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

## Pages
| Page | What it shows |
|---|---|
| Home `/` | Animated landing page with your latest videos |
| Library `/library` | Tabs: **Videos** (grid or table, search, filters), **Stories** (hook, script, storyboard pictures), **Experiments** |
| Video `/library/<id>` | Player + **Step by step** (all 22 pipeline steps in order), **All pictures**, **Notes** |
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
  It only reads. `server/steps.js` lists the pipeline steps in the same order as `REELIX/cli/pipeline.mjs`.
- `src/components/ui` holds every shared component. Pages are built only from those.
- Themes: `src/themes` (registry + token files). See CLAUDE.md for how to add or hide a palette.

Rules for working on this project are in [CLAUDE.md](CLAUDE.md).
