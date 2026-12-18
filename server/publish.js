// Channels and the published mark (15 Dec 2026, major improvement 1.2). They live only in the REELIX database
// (REELIX/library/reelix.db, table `videos`): no file in the video folder changes. This is the only place where the API
// writes to that database on the user's click. Without a database, nothing is marked and marking is refused with a clear message.
import path from "node:path";
import { exists, readJson, safeJoin, isDeleted } from "./fsx.js";
import { withDb, theDb } from "./db.js";
import { HttpError } from "./runs.js";

const PLATFORMS = ["youtube", "instagram", "facebook"];
const NONE = { channel: "default", published: false, publishedAt: null, platforms: [], link: "", note: "" };

/** { channel, publish: { published, at, platforms, link, note } } for one video (list and detail). */
export function publishOf(id) {
  const m = withDb((db) => db.videoMeta(id), NONE) || NONE;
  return { channel: m.channel, publish: { published: m.published, at: m.publishedAt, platforms: m.platforms, link: m.link, note: m.note } };
}

/** Cache hits and Claude usage of one video, for its page. null when the database has nothing about it. */
export function videoExtras(id) {
  return withDb((db) => {
    const cache = db.cacheStats(id), usage = db.usageOf(id).total;
    return { cache: Object.keys(cache).length ? cache : null, usage: usage.runs ? usage : null };
  }, { cache: null, usage: null });
}

export const channelList = () => withDb((db) => db.channels(), []);
export const dbInfo = () => withDb((db) => ({ on: true, file: db.file, counts: db.counts(), cache: db.cacheStats() }), { on: false });

/** POST /api/videos/:id/publish { published: true | false, platforms: ["youtube" ...], link, note }. Only a finished video can be marked. */
export function setPublished(root, id, body) {
  const videosDir = path.join(root, "videos");
  const dir = typeof id === "string" && id && !id.includes("/") ? safeJoin(videosDir, id) : null;
  if (!dir || dir === videosDir || !readJson(path.join(dir, "brief.json")) || isDeleted(dir)) throw new HttpError(404, "That video was not found.");
  if (!theDb()) throw new HttpError(503, "The REELIX database is not in use (REELIX_DB=0 or library/reelix.db could not be opened), so nothing can be marked.");
  const on = body?.published === true;
  if (on && !(exists(path.join(dir, "final.mp4")) && exists(path.join(dir, "lessons.md")))) throw new HttpError(409, "This video is not finished yet. Only a finished video can be marked as published.");
  const platforms = Array.isArray(body?.platforms) ? [...new Set(body.platforms.filter((p) => PLATFORMS.includes(p)))] : [];
  const link = typeof body?.link === "string" && /^https?:\/\/\S+$/.test(body.link.trim()) ? body.link.trim().slice(0, 300) : "";
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 300) : "";
  const meta = withDb((db) => { db.syncVideo(id); return db.setPublished(id, on, { platforms, link, note }); });
  if (!meta) throw new HttpError(500, "Could not save the mark in the database.");
  return { ok: true, id, ...publishOf(id) };
}
