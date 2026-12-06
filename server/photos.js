// Character photos (1 Dec 2026): the second thing besides starting a run that FE-Reelix may write into REELIX.
// While a run waits in REELIX's "photos" step (cli/pipeline.mjs), the video folder has characters/photo-request.json
// (who, kind, species, shots, until). The user uploads up to 6 photos per character here; they are saved as
// characters/upload/<name>-1..6.<ext>. Continue / Skip writes characters/photo-answer.json and the pipeline carries on.
// Writes are allowed ONLY into those two places, ONLY while that request is open, and ONLY for the running video.
import fs from "node:fs";
import path from "node:path";
import { readJson, exists, ls, mediaUrl } from "./fsx.js";

export const MAX_PHOTOS = 6;
const MAX_BYTES = 15 * 1024 * 1024;   // one photo
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heic" };
const PHOTO = /^(.+)-(\d+)\.(jpg|png|webp|heic)$/i;

class PhotoError extends Error { constructor(status, message) { super(message); this.status = status; } }
export { PhotoError };

const paths = (dir) => ({ req: path.join(dir, "characters", "photo-request.json"), ans: path.join(dir, "characters", "photo-answer.json"), up: path.join(dir, "characters", "upload") });

/** The open request of a video folder, or null (no request, already answered, or the step finished). */
function openRequest(dir) {
  const p = paths(dir);
  if (!exists(p.req) || exists(p.ans) || exists(path.join(dir, "photos-done.json"))) return null;
  const req = readJson(p.req);
  return Array.isArray(req?.characters) ? req : null;
}

/** One character's uploads, in order (photo 1 = the main one). */
function uploads(dir, slugName) {
  return ls(paths(dir).up, PHOTO).map((f) => ({ f, m: PHOTO.exec(f) })).filter((x) => x.m[1] === slugName)
    .sort((a, b) => Number(a.m[2]) - Number(b.m[2])).map((x) => x.f);
}

/** For the run status: what the run is asking for, with the photos uploaded so far. null = nothing asked. */
export function photoRequest(root, id) {
  if (!id) return null;
  const dir = path.join(root, "videos", id);
  const req = openRequest(dir);
  if (!req) return null;
  return {
    until: req.until, max: req.max || MAX_PHOTOS,
    characters: req.characters.map((c) => ({ ...c, photos: uploads(dir, c.slug).map((f) => ({ name: f, url: `${mediaUrl("videos", id, `characters/upload/${f}`)}?v=${(() => { const st = fs.statSync(path.join(paths(dir).up, f)); return `${Math.round(st.ctimeMs * 1000)}-${st.size}`; })()}` })) })),
  };
}

/** Checks shared by every write: the run is alive, it is this video, the request is open, the character is asked for. */
function target(root, run, body, needWho = true) {
  if (run.state !== "running" || run.external || !run.id) throw new PhotoError(409, "No video is waiting for photos.");
  const dir = path.join(root, "videos", run.id);
  const req = openRequest(dir);
  if (!req) throw new PhotoError(409, "This video is not asking for photos any more.");
  if (!needWho) return { dir };
  const who = req.characters.find((c) => c.slug === body?.slug);
  if (!who) throw new PhotoError(400, "That character is not in this video.");
  fs.mkdirSync(paths(dir).up, { recursive: true });
  return { dir, who };
}

/** Number a character's files 1..n in the given order (through temporary names, so nothing is overwritten). */
function renumber(dir, slugName, order) {
  const up = paths(dir).up;
  const tmp = order.map((f, i) => { const t = path.join(up, `.tmp-${i}-${f}`); fs.renameSync(path.join(up, f), t); return { t, ext: PHOTO.exec(f)[3].toLowerCase() }; });
  tmp.forEach(({ t, ext }, i) => fs.renameSync(t, path.join(up, `${slugName}-${i + 1}.${ext}`)));
}

/** Add photos (several at once). body: { slug, files: [{ name, data: "data:image/jpeg;base64,..." }] }. Above 6 the rest are skipped. */
export function addPhotos(root, run, body) {
  const { dir, who } = target(root, run, body);
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length) throw new PhotoError(400, "Choose at least one photo.");
  const have = uploads(dir, who.slug);
  const room = MAX_PHOTOS - have.length;
  const bad = [];
  let n = have.length, added = 0;
  for (const file of files.slice(0, Math.max(0, room))) {
    const m = /^data:([a-z/+-]+);base64,(.+)$/i.exec(String(file?.data || ""));
    const ext = m && TYPES[m[1].toLowerCase()];
    const bytes = ext ? Buffer.from(m[2], "base64") : null;
    if (!bytes || bytes.length > MAX_BYTES) { bad.push(String(file?.name || "photo")); continue; }
    n += 1; added += 1;
    fs.writeFileSync(path.join(paths(dir).up, `${who.slug}-${n}.${ext}`), bytes);
  }
  const skipped = Math.max(0, files.length - Math.max(0, room));
  return { added, skipped, bad };
}

/** Keep these photos in this order (a photo left out is deleted). body: { slug, order: [file names] }. */
export function setPhotos(root, run, body) {
  const { dir, who } = target(root, run, body);
  const have = uploads(dir, who.slug);
  const order = (Array.isArray(body.order) ? body.order : []).filter((f, i, a) => have.includes(f) && a.indexOf(f) === i);
  for (const f of have) if (!order.includes(f)) fs.rmSync(path.join(paths(dir).up, f));
  renumber(dir, who.slug, order);
  return { kept: order.length };
}

/** Continue (use the uploads, search for the rest) or Skip (search for everyone, uploads still count). body: { answer }. */
export function answerPhotos(root, run, body) {
  const { dir } = target(root, run, body, false);
  const answer = body?.answer === "skip" ? "skip" : "continue";
  fs.writeFileSync(paths(dir).ans, JSON.stringify({ answer, at: new Date().toISOString(), from: "FE-Reelix" }, null, 1));
  return { answer };
}
