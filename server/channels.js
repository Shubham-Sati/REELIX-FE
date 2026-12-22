// Channels (19 Dec 2026, major improvement 2; REELIX optimizations/2026-12-19-channels). A channel keeps its own style and
// logo; the app shows the open channel's Shorts, videos, ideas, clips and analytics. The files are the source:
// REELIX/channels/<id>/channel.json + logo.<png|jpg|webp>, checked and written by REELIX's own cli/channels.mjs (the same
// rules as `reelix --channel`), and copied into the REELIX database after every change.
//   GET  /api/channels                 -> every channel with its logo URL and counts (Shorts, videos, ideas, total = Shorts + videos)
//   POST /api/channels                 -> new channel { channel: {...}, logo: "data:image/...;base64,..." | null }
//   POST /api/channels/:id             -> edit it { channel: {...}, logo: undefined (keep) | null (remove) | "data:..." (new) }
//   POST /api/channels/:id/delete      -> mark it deleted (Default and a channel with videos cannot be deleted)
//   GET  /media/channels/:id/<logo>    -> its logo picture
// The app writes only these two files per channel; video folders are never moved or changed.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { exists, mediaUrl, safeJoin } from "./fsx.js";
import { withDb } from "./db.js";
import { HttpError, runStatus } from "./runs.js";
import { listIdeas } from "./ideas.js";

let loading = null;
/** REELIX/cli/channels.mjs (no npm packages, no other REELIX imports). Rejects with a clear message when it is missing. */
export function channelsModule(root) {
  const file = path.join(root, "cli", "channels.mjs");
  if (!exists(file)) return Promise.reject(new HttpError(500, `Channels need REELIX's cli/channels.mjs (not found at ${file}).`));
  // loaded again when the file changes (Node keeps an imported module for the life of the process, and the dev server lives long)
  const v = fs.statSync(file).mtimeMs;
  if (!loading || loading.v !== v) { loading = import(`${pathToFileURL(file).href}?v=${v}`).catch((e) => { loading = null; throw e; }); loading.v = v; }
  return loading;
}

/** The logo's URL, with its change time so a new logo shows at once (the browser cache keys on the URL). */
function logoUrl(root, c) {
  if (!c.logoFile) return null;
  const t = fs.statSync(path.join(root, "channels", c.id, c.logoFile), { throwIfNoEntry: false })?.mtimeMs;
  return `${mediaUrl("channels", c.id, c.logoFile)}${t ? `?v=${Math.round(t)}` : ""}`;
}

/** The channel's growth stats (REELIX/channels/<id>/stats.md, the user, 21 Dec 2026): a dated analysis added on top about once
 *  a week from YouTube Studio. null when the channel has none yet. Read only: the app never writes it. */
function growthStats(root, id) {
  const file = safeJoin(path.join(root, "channels"), path.join(String(id), "stats.md"));
  if (!file || !exists(file)) return null;
  try { return fs.readFileSync(file, "utf8").slice(0, 200000); } catch { return null; }
}

/** GET /api/channels: every channel (Default first) with { logo, counts: { shorts, videos, ideas } }. */
export async function listChannelsApi(root) {
  const m = await channelsModule(root);
  const videos = m.videoCounts(root);
  const ideas = {};
  for (const d of listIdeas(root).ideas) ideas[d.channel] = (ideas[d.channel] || 0) + 1;
  return m.listChannels(root).map(({ logoFile, ...c }) => ({
    ...c, logo: logoUrl(root, { ...c, logoFile }), stats: growthStats(root, c.id),
    counts: { shorts: videos[c.id]?.shorts || 0, videos: videos[c.id]?.videos || 0, ideas: ideas[c.id] || 0, total: (videos[c.id]?.shorts || 0) + (videos[c.id]?.videos || 0) },
  }));
}

const sync = () => withDb((db) => db.syncChannels());
/** The module throws plain Errors for things the user typed wrong: send them back as 400 with the same words. */
const asked = (fn) => { try { return fn(); } catch (e) { throw e instanceof HttpError ? e : new HttpError(400, e.message); } };

/** POST /api/channels and /api/channels/:id. Returns the saved channel as the list shows it. */
export async function saveChannelApi(root, id, body = {}) {
  const m = await channelsModule(root);
  const input = body.channel && typeof body.channel === "object" ? body.channel : {};
  if (id && !m.getChannel(root, id)) throw new HttpError(404, "That channel was not found.");
  if (body.logo !== undefined && body.logo !== null && typeof body.logo !== "string") throw new HttpError(400, "The logo must be a picture.");
  const saved = asked(() => m.saveChannel(root, input, { id: id || null, logo: body.logo }));
  sync();
  return (await listChannelsApi(root)).find((c) => c.id === saved.id);
}

/** POST /api/channels/:id/delete */
export async function deleteChannelApi(root, id) {
  const m = await channelsModule(root);
  // a video being made for it may not have its brief.json yet (so it is not counted): never delete the channel under it
  const run = runStatus(root);
  if (run.state === "running" && run.channel === id) throw new HttpError(409, "A video is being made for this channel right now. Delete it after that run ends.");
  const out = asked(() => m.deleteChannel(root, id));
  sync();
  return out;
}

/** GET /media/channels/:id/<logo.png|jpg|webp>: the logo file, or null when it is not one. */
export function channelLogoFile(root, id, name) {
  if (!/^logo\.(png|jpg|webp)$/.test(name || "") || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id || "")) return null;
  const file = safeJoin(path.join(root, "channels", id), name);
  return file && exists(file) ? file : null;
}
