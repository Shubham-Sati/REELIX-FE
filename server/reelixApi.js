// Local, read-only API for the REELIX repo. It runs inside the Vite dev/preview server (no separate backend).
//   GET /api/health                 -> is the REELIX folder found?
//   GET /api/videos                 -> every video folder, summarised (+ its story: lines and shot pictures)
//   GET /api/videos/:id             -> one video: every pipeline step in order (server/steps.js), all pictures, notes
//   GET /api/experiments            -> every experiment folder + the top-level docs (VERSIONS.md ...)
//   GET /api/experiments/:id        -> one experiment: STATS.md + its pictures and videos
//   GET /media/videos/:id/<path>    -> a file inside a video folder (Range requests work, so videos can seek)
//   GET /media/experiments/:id/<path>
//   GET /api/analytics             -> numbers per video for the Analytics page (scores, time per step, problems found)
//   GET /api/ideas                 -> saved ideas from `reelix viral-ideas`, and whether each already has a video
//   GET /api/optimizations          -> every change to the main pipeline (REELIX/optimizations/<date>-<name>/meta.json), open ones first
//   GET /api/optimizations/:id      -> one of them: meta + 1-baseline.md, 2-plan.md, 3-test.md, 4-conclusion.md
//   GET /media/docs/<file>          -> a picture from REELIX/docs/images (README samples)
//   GET /media/clips/:job/<file>    -> a clip, its poster or its .srt (REELIX/clips)
//   GET  /api/extras | /api/clips | /api/clips/check?video=|url=   POST /api/extras (+ /stop, /clear), /api/videos/:id/thumbnail  (server/extras.js)
//   GET /media/voices/<file>        -> a voice sample from REELIX/library/voices/samples (create dialog, Voice step)
//   GET /media/narrators/<file>     -> a Qwen narrator voice from REELIX/library/voices/narrators (create dialog, Narrator pick)
//   GET /media/feel/<engine>/<voice>/<n>.mp3 -> a voice's feeling sample (create dialog, Voice step; REELIX/library/voices/feel)
//   GET /media/music/<file>         -> a music mood sample from REELIX/library/music/samples (channel form)
// Everything above is read-only. The one exception is making a video (server/runs.js):
//   GET  /api/create-options        -> the look tree for the Create dialog (from REELIX/config)
//   GET  /api/run                   -> is a video being made, how far is it
//   POST /api/run                   -> start (or continue) a video: runs the same reelix command as the terminal
//   POST /api/run/stop              -> stop it          POST /api/run/clear -> forget the last result
//   POST /api/run/photos/add|order|answer -> the run's character photos (server/photos.js): only while the run waits for them,
//                                   only into <video>/characters/upload/ and characters/photo-answer.json
//   GET  /api/ideas/find            -> is a "Find ideas" search running, how far is it (server/ideasFind.js)
//   POST /api/ideas/find            -> find new ideas: runs the same command as `reelix viral-ideas [n] [topic]`
//   POST /api/ideas/find/stop|clear -> stop it / forget the last result
//   GET  /api/channels              -> the channels with logo and counts; POST /api/channels (+ /:id, /:id/delete) saves one
//                                   (server/channels.js: only REELIX/channels/<id>/channel.json + logo; GET /media/channels/:id/<logo>)
//   GET  /api/db                    -> is the REELIX database in use, rows per table, cache hits
//   POST /api/videos/:id/publish    -> mark a finished video as published, or take the mark away (server/publish.js; database only)
//   POST /api/ideas/:name/delete   -> mark a saved idea as deleted (REELIX/ideas/deleted.json; the idea stays in its list file, the app hides it)
//   POST /api/videos/:id/delete     -> mark a video as deleted (writes deleted.json in its folder; the folder and files stay, the app hides it)
import fs from "node:fs";
import path from "node:path";
import { MIME, IMAGE, VIDEO, AUDIO, natural, exists, stat, readJson, readText, srtText, ls, dirs, mediaUrl, dateOf, safeJoin, liveVideoDirs, isDeleted } from "./fsx.js";
import { videoSteps, PHASES } from "./steps.js";
import { deleteIdea, listIdeas } from "./ideas.js";
import { analytics } from "./analytics.js";
import { listOptimizations, optimizationDetail } from "./optimizations.js";
import { addPhotos, answerPhotos, setPhotos } from "./photos.js";
import { answerScript, approveCharacters } from "./scriptApproval.js";
import { pictureTries, pickTry } from "./tries.js";
import { clearFind, findStatus, startFind, stopFind } from "./ideasFind.js";
import { initDb, withDb } from "./db.js";
import { extraStatus, startExtra, stopExtra, clearExtra, checkClips, listClips, videoKit, useThumbnail } from "./extras.js";
import { dbInfo, publishOf, setPublished, videoExtras } from "./publish.js";
import { listChannelsApi, saveChannelApi, deleteChannelApi, channelLogoFile } from "./channels.js";
import { HttpError, clearRun, createOptions, deleteVideo, runStatus, startRun, stopRun } from "./runs.js";

function videoSummary(root, id) {
  const dir = path.join(root, "videos", id);
  const brief = readJson(path.join(dir, "brief.json"));
  if (!brief) return null;
  const script = readJson(path.join(dir, "script.json"));
  const board = readJson(path.join(dir, "storyboard.json"));
  const review = readJson(path.join(dir, "review.json"));
  const reviewMd = readText(path.join(dir, "review.md")) || "";
  const timeline = readJson(path.join(dir, "project", "timeline.json"));
  const lines = readJson(path.join(dir, "assets", "lines.json"));
  const images = ls(path.join(dir, "assets", "images"), IMAGE).filter((f) => !/_fg\./.test(f));
  const stills = ls(path.join(dir, "logs"), /^still-.*\.png$/i);
  const clips = ls(path.join(dir, "assets", "clips"), VIDEO);
  const final = stat(path.join(dir, "final.mp4"));
  const u = (rel) => mediaUrl("videos", id, rel);
  const poster = exists(path.join(dir, "thumbnail.png")) ? u("thumbnail.png")
    : images[0] ? u(`assets/images/${images[0]}`) : stills[0] ? u(`logs/${stills[0]}`) : null;
  const fixed = /score:\s*\**\s*([\d.]+)/i.exec(reviewMd);
  const shotPicture = (scene, k) => {
    const hit = images.find((f) => f.replace(/\.[a-z]+$/i, "") === `s${scene}_${k}`);
    if (hit) return u(`assets/images/${hit}`);
    const still = stills.filter((f) => new RegExp(`^still-S${scene}_${k}[a-z]?\\.png$`, "i").test(f)).pop();
    return still ? u(`logs/${still}`) : null;
  };
  const shots = (board?.scenes || []).flatMap((sc) => (sc.shots || []).map((sh, k) => ({
    name: `s${sc.id}_${k}`, scene: sc.id, label: sc.label || "", image: shotPicture(sc.id, k),
    text: sh.imagePrompt || sh.action || sh.brief3d || sh.text || "",
  })));
  return {
    id, date: dateOf(id), name: brief.name || id,
    title: script?.title || brief.title || id,
    about: brief.about || "",
    format: brief.format || "short", style: brief.style || "animated", styleLabel: brief.styleLabel || brief.style || "",
    look: brief.look || "painted", lookLabel: brief.lookLabel || "Realistic painting", voiceEngine: brief.voiceEngine || "classic",
    width: brief.width, height: brief.height,
    // finished = the whole pipeline ran: final.mp4 AND lessons.md (the last step), the same rule as REELIX cli/reelix.mjs.
    // final.mp4 alone appears at the render step, before review, fix, thumbnail, subtitles and memory.
    status: final && exists(path.join(dir, "lessons.md")) ? "finished" : "in progress",
    durationSec: timeline?.durationSec ?? lines?.durationSec ?? null,
    score: fixed ? Number(fixed[1]) : review?.score ?? null,
    firstScore: review?.score ?? null,
    poster, video: final ? u("final.mp4") : null, videoBytes: final?.size ?? 0,
    updated: (final || stat(dir))?.mtime?.toISOString() ?? null,
    counts: { pictures: images.length || stills.length, clips: clips.length, lines: script?.lines?.length ?? 0, shots: shots.length },
    story: { hook: script?.hook || "", cta: script?.cta || "", lines: (script?.lines || []).map((l) => ({ scene: l.scene ?? null, speaker: l.speaker || "", emotion: l.emotion || "", text: l.text || "" })), shots },
    folder: dir,
    ...publishOf(id),   // published mark (REELIX database)
    channel: brief.channel || "default",   // the channel it was made for (brief.json; none = Default, 19 Dec 2026)
  };
}

function videoDetail(root, id) {
  const summary = videoSummary(root, id);
  if (!summary) return null;
  const dir = path.join(root, "videos", id);
  const u = (rel) => mediaUrl("videos", id, rel);
  const group = (title, rel, re, skip) => ({ title, items: ls(path.join(dir, rel), re).filter((f) => !skip || !skip.test(f)).map((f) => ({ name: f, url: u(rel ? `${rel}/${f}` : f), caption: f.replace(/\.[a-z0-9]+$/i, "") })) });
  const gallery = [
    group("Shot pictures", "assets/images", IMAGE, /_fg\./),
    group("3D test frames", "logs", /^still-.*\.png$/i),
    group("Characters", "characters", IMAGE),
    group("Foreground layers", "assets/images", /_fg\.(png|webp)$/i),
    group("Render frames", "logs/frames", IMAGE),
    group("Review frames", "logs/review-frames", IMAGE),
  ].filter((g) => g.items.length);
  const notes = [["YouTube text", "youtube.md"], ["YouTube text (Hindi)", "youtube.hi.md"], ["Review", "review.md"], ["Lessons", "lessons.md"], ["Run stats", "RUN-STATS.md"], ["Research", "research.md"], ["Brief", "brief.md"]]
    .map(([title, file]) => ({ title, file, text: readText(path.join(dir, file)) })).filter((x) => x.text);
  return {
    ...summary, phases: PHASES, steps: videoSteps(root, id), gallery, notes,
    review: readJson(path.join(dir, "review.json")),
    thumbnail: exists(path.join(dir, "thumbnail.png")) ? u("thumbnail.png") : null,
    youtube: readText(path.join(dir, "youtube.md")),
    upload: uploadText(dir, u),
    kit: videoKit(root, id),   // thumbnail choices and dubbed versions (server/extras.js)
    tries: { shots: pictureTries(root, id, "shot"), heroes: pictureTries(root, id, "hero") },
    ...videoExtras(id),   // cache hits and Claude usage of this video (REELIX database)
  };
}

/** The YouTube upload text in one place (user, 6 Dec 2026): title, description, tags and subtitles, per language.
 *  English: youtube.md + subtitles.en.srt; Hindi: youtube.hi.md + subtitles.hi.srt (REELIX "subtitles" step). */
function uploadText(dir, u) {
  const parse = (md) => {
    if (!md) return null;
    const out = {}; let key = null;
    for (const line of md.split("\n")) {
      const h = /^#{1,3}\s*(title|description|tags|hashtags|chapters)\b/i.exec(line.trim());
      if (h) { key = h[1].toLowerCase(); out[key] = []; continue; }
      if (/^#{1,3}\s/.test(line.trim())) { key = null; continue; }
      if (key) out[key].push(line);
    }
    const clean = (k) => (out[k] || []).join("\n").replace(/^\s*\(\d+ (chars|characters)\)\s*$/gim, "").trim();
    return { title: clean("title"), description: clean("description"), tags: clean("tags"), hashtags: clean("hashtags"), chapters: clean("chapters") };
  };
  const lang = (code, label, md, srt) => {
    const meta = parse(readText(path.join(dir, md))), sub = readText(path.join(dir, srt));
    return meta || sub ? { code, label, ...(meta || { title: "", description: "", tags: "" }), subtitles: srtText(sub), subtitlesFile: sub ? srt : null, subtitlesUrl: sub ? u(srt) : null } : null;
  };
  const langs = [lang("en", "English", "youtube.md", "subtitles.en.srt"), lang("hi", "Hindi", "youtube.hi.md", "subtitles.hi.srt")].filter(Boolean);
  return langs.length ? langs : null;
}

function walkMedia(base, rel = "", depth = 0, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(path.join(base, rel), { withFileTypes: true }); } catch { return out; }
  for (const entry of entries.sort((a, b) => natural(a.name, b.name))) {
    if (out.length >= 120) break;
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    if (!rel && entry.isDirectory() && (entry.name === "downloads" || entry.name === "assets")) continue;   // kit experiments: downloaded kits and model copies are inputs, not results
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { if (depth < 2) walkMedia(base, r, depth + 1, out); }
    else if (IMAGE.test(entry.name) || VIDEO.test(entry.name) || AUDIO.test(entry.name)) out.push(r);   // audio: voice tests (wav, mp3)
  }
  return out;
}

function experimentSummary(root, id, full = false) {
  const dir = path.join(root, "docs", "experiments", id);
  const notes = readText(path.join(dir, "STATS.md")) || readText(path.join(dir, "README.md"));
  const media = walkMedia(dir);
  const heading = /^#\s+(.+)$/m.exec(notes || "");
  const title = (heading ? heading[1] : id.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " ")).replace(/^Stats:\s*/i, "");
  const firstImage = media.find((f) => IMAGE.test(f));
  const summary = {
    id, date: dateOf(id), title, folder: dir,
    poster: firstImage ? mediaUrl("experiments", id, firstImage) : null,
    counts: { pictures: media.filter((f) => IMAGE.test(f)).length, videos: media.filter((f) => VIDEO.test(f)).length, audio: media.filter((f) => AUDIO.test(f)).length },
    hasNotes: Boolean(notes),
    // the channel it was for (19 Dec 2026): meta.json "channel" in the experiment folder; none = common to all channels
    channel: readJson(path.join(dir, "meta.json"))?.channel || null,
  };
  if (!full) return summary;
  return { ...summary, notes, media: media.map((f) => ({ name: f, url: mediaUrl("experiments", id, f), caption: f, kind: VIDEO.test(f) ? "video" : AUDIO.test(f) ? "audio" : "image" })) };
}

function sendJson(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function sendFile(req, res, file) {
  const info = stat(file);
  if (!info || !info.isFile()) return sendJson(res, 404, { error: "file not found" });
  const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
    if (start > end || start >= info.size) { res.writeHead(416, { "Content-Range": `bytes */${info.size}` }); return res.end(); }
    res.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${info.size}`, "Content-Length": end - start + 1 });
    if (req.method === "HEAD") return res.end();
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": info.size, "Cache-Control": "max-age=30" });
  if (req.method === "HEAD") return res.end();
  return fs.createReadStream(file).pipe(res);
}

/** POST is only accepted from this app's own pages: JSON body, same origin, local host. A page on another site cannot start a run. */
function trustedPost(req) {
  const host = String(req.headers.host || "");
  const origin = String(req.headers.origin || "");
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const sameOrigin = !origin || origin === `http://${host}` || origin === `https://${host}`;
  return local && sameOrigin && String(req.headers["content-type"] || "").startsWith("application/json");
}

function readBody(req, limit = 20000) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; if (raw.length > limit) { reject(new HttpError(413, "Request too large.")); req.destroy(); } });
    req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new HttpError(400, "Body must be JSON.")); } });
    req.on("error", reject);
  });
}

/** Keep the database's `videos` rows in step with what the list shows (written only when a row's numbers changed). */
const lastRow = new Map();
function noteVideos(list) {
  withDb((db) => {
    for (const v of list) {
      const row = { id: v.id, channel: v.channel || "default", name: v.name, title: v.title, about: v.about, format: v.format, style: v.style, look: v.look, voiceEngine: v.voiceEngine,
        durationSec: v.durationSec, score: v.score, firstScore: v.firstScore, updated: v.updated, state: v.status, deleted: false };
      const sig = JSON.stringify(row);
      if (lastRow.get(v.id) !== sig) { db.upsertVideo(row); lastRow.set(v.id, sig); }
    }
  });
  return list;
}

export default function reelixApi({ root }) {
  initDb(root);
  const videosDir = path.join(root, "videos");
  const expDir = path.join(root, "docs", "experiments");
  const handler = (req, res, next) => {
    let parts;
    try { parts = new URL(req.url, "http://localhost").pathname.split("/").filter(Boolean).map(decodeURIComponent); } catch { return next(); }
    if (parts[0] !== "api" && parts[0] !== "media") return next();
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "run") {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      if (parts[2] === "photos") {   // up to 6 photos as base64 in one body: allow ~100 MB here only
        const photo = { add: addPhotos, order: setPhotos, answer: answerPhotos }[parts[3]];
        if (!photo || parts.length > 4) return sendJson(res, 404, { error: "unknown endpoint" });
        return readBody(req, 100 * 1024 * 1024).then((body) => { const result = photo(root, runStatus(root), body); return sendJson(res, 200, { ...runStatus(root), result }); })
          .catch((err) => sendJson(res, err?.status || 500, { error: String(err?.message || err) }));
      }
      if (["script", "characters"].includes(parts[2]) && parts.length === 3) {   // approve the script or ask for changes; approve the new characters (Puppet 2D)
        const answer = parts[2] === "script" ? answerScript : approveCharacters;
        return readBody(req).then((body) => { const result = answer(root, runStatus(root), body); return sendJson(res, 200, { ...runStatus(root), result }); })
          .catch((err) => sendJson(res, err?.status || 500, { error: String(err?.message || err) }));
      }
      const action = { undefined: startRun, stop: stopRun, clear: clearRun }[parts[2]];
      if (!action || parts.length > 3) return sendJson(res, 404, { error: "unknown endpoint" });
      return readBody(req).then((body) => action(root, body)).then((out) => sendJson(res, 200, out))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "ideas" && parts[2] === "find") {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      const action = { undefined: startFind, stop: stopFind, clear: clearFind }[parts[3]];
      if (!action || parts.length > 4) return sendJson(res, 404, { error: "unknown endpoint" });
      return readBody(req).then((body) => action(root, body)).then((out) => sendJson(res, 200, out))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "videos" && parts[3] === "pick" && parts.length === 4) {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      if (!safeJoin(videosDir, parts[2]) || parts[2].includes("/")) return sendJson(res, 404, { error: "video not found" });
      return readBody(req).then((body) => sendJson(res, 200, { result: pickTry(root, parts[2], body), tries: { shots: pictureTries(root, parts[2], "shot"), heroes: pictureTries(root, parts[2], "hero") } }))
        .catch((err) => sendJson(res, err?.status || 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "extras") {   // thumbnail choices, Hindi version, clips (server/extras.js)
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      const action = { undefined: startExtra, stop: stopExtra, clear: clearExtra }[parts[2]];
      if (!action || parts.length > 3) return sendJson(res, 404, { error: "unknown endpoint" });
      return readBody(req).then((body) => sendJson(res, 200, action === startExtra ? startExtra(root, body) : action()))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "videos" && parts[3] === "thumbnail" && parts.length === 4) {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      return readBody(req).then((body) => sendJson(res, 200, useThumbnail(root, parts[2], body)))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "videos" && parts[3] === "publish" && parts.length === 4) {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      return readBody(req).then((body) => sendJson(res, 200, setPublished(root, parts[2], body)))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "channels" && parts.length >= 2 && parts.length <= 4) {   // server/channels.js
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      if (parts.length === 4 && parts[3] !== "delete") return sendJson(res, 404, { error: "unknown endpoint" });
      // a logo travels as base64 inside the JSON (2 MB at most): allow ~3 MB here only
      return readBody(req, 3 * 1024 * 1024).then((body) => (parts[3] === "delete" ? deleteChannelApi(root, parts[2]) : saveChannelApi(root, parts[2] || null, body)))
        .then((out) => sendJson(res, 200, out))
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "ideas" && parts[3] === "delete" && parts.length === 4) {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      return readBody(req).then(() => sendJson(res, 200, deleteIdea(root, parts[2])))
        .catch((e) => sendJson(res, e.status || 500, { error: e.message || "Could not delete the idea." }));
    }
    if (req.method === "POST" && parts[0] === "api" && parts[1] === "videos" && parts[3] === "delete" && parts.length === 4) {
      if (!trustedPost(req)) return sendJson(res, 403, { error: "not allowed" });
      return readBody(req).then(() => { const out = deleteVideo(root, parts[2]); withDb((db) => db.syncVideo(parts[2])); return sendJson(res, 200, out); })
        .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
    }
    if (req.method !== "GET" && req.method !== "HEAD") return sendJson(res, 405, { error: "read-only" });
    try {
      if (parts[0] === "api") {
        if (parts[1] === "health") return sendJson(res, 200, { ok: exists(videosDir), root });
        if (parts[1] === "ideas" && parts.length === 2) return sendJson(res, 200, listIdeas(root));
        if (parts[1] === "ideas" && parts[2] === "find" && parts.length === 3) return sendJson(res, 200, findStatus(root));
        if (parts[1] === "analytics" && parts.length === 2) return sendJson(res, 200, analytics(root));
        if (parts[1] === "create-options" && parts.length === 2) return sendJson(res, 200, createOptions(root));
        if (parts[1] === "run" && parts.length === 2) return sendJson(res, 200, runStatus(root));
        if (parts[1] === "extras" && parts.length === 2) return sendJson(res, 200, extraStatus());
        if (parts[1] === "clips" && parts.length === 2) return sendJson(res, 200, listClips(root));
        if (parts[1] === "clips" && parts[2] === "check" && parts.length === 3) {
          const q = new URL(req.url, "http://localhost").searchParams;
          return Promise.resolve().then(() => checkClips(root, { video: q.get("video"), url: q.get("url") })).then((out) => sendJson(res, 200, out))
            .catch((err) => sendJson(res, err instanceof HttpError ? err.status : 500, { error: String(err?.message || err) }));
        }
        if (parts[1] === "channels" && parts.length === 2) return void listChannelsApi(root).then((out) => sendJson(res, 200, out), (err) => sendJson(res, err?.status || 500, { error: String(err?.message || err) }));
        if (parts[1] === "db" && parts.length === 2) return sendJson(res, 200, dbInfo());
        if (parts[1] === "videos" && !parts[2]) return sendJson(res, 200, noteVideos(liveVideoDirs(videosDir).map((id) => videoSummary(root, id)).filter(Boolean).reverse()));
        if (parts[1] === "videos") {
          const ok = parts.length === 3 && safeJoin(videosDir, parts[2]) && !parts[2].includes("/");
          if (ok && isDeleted(path.join(videosDir, parts[2]))) return sendJson(res, 404, { error: "This video was deleted from the app. Its folder is still in REELIX/videos." });
          const video = ok ? videoDetail(root, parts[2]) : null;
          return video ? sendJson(res, 200, video) : sendJson(res, 404, { error: "video not found" });
        }
        if (parts[1] === "optimizations" && parts.length === 2) return sendJson(res, 200, listOptimizations(root));
        if (parts[1] === "optimizations") {
          const optDir = path.join(root, "optimizations");
          const found = parts.length === 3 && !parts[2].includes("/") && safeJoin(optDir, parts[2]) ? optimizationDetail(root, parts[2]) : null;
          return found ? sendJson(res, 200, found) : sendJson(res, 404, { error: "optimization not found" });
        }
        if (parts[1] === "experiments" && !parts[2]) {
          const docs = ls(expDir, /\.md$/i).map((f) => ({ file: f, title: f.replace(/\.md$/i, "").replace(/-/g, " "), text: readText(path.join(expDir, f)) }));
          return sendJson(res, 200, { experiments: dirs(expDir).map((id) => experimentSummary(root, id)).reverse(), docs });
        }
        if (parts[1] === "experiments") {
          const ok = parts.length === 3 && !parts[2].includes("/") && safeJoin(expDir, parts[2]) && stat(path.join(expDir, parts[2]))?.isDirectory();
          return ok ? sendJson(res, 200, experimentSummary(root, parts[2], true)) : sendJson(res, 404, { error: "experiment not found" });
        }
        return sendJson(res, 404, { error: "unknown endpoint" });
      }
      if (parts[1] === "voices" && parts.length === 3) {   // voice samples for the create dialog (REELIX/library/voices/samples)
        const sample = safeJoin(path.join(root, "library", "voices", "samples"), parts[2]);
        return sample && AUDIO.test(sample) ? sendFile(req, res, sample) : sendJson(res, 404, { error: "file not found" });
      }
      if (parts[1] === "narrators" && parts.length === 3) {   // Qwen narrator voices for the create dialog (REELIX/library/voices/narrators)
        const clip = safeJoin(path.join(root, "library", "voices", "narrators"), parts[2]);
        return clip && AUDIO.test(clip) ? sendFile(req, res, clip) : sendJson(res, 404, { error: "file not found" });
      }
      if (parts[1] === "feel" && parts.length === 5) {   // a voice's feeling sample (REELIX/library/voices/feel/<engine>/<voice>/<n>.mp3)
        const clip = safeJoin(path.join(root, "library", "voices", "feel"), path.join(parts[2], parts[3], parts[4]));
        return clip && AUDIO.test(clip) ? sendFile(req, res, clip) : sendJson(res, 404, { error: "file not found" });
      }
      if (parts[1] === "music" && parts.length === 3) {   // music mood samples for the channel form (REELIX/library/music/samples)
        const sample = safeJoin(path.join(root, "library", "music", "samples"), parts[2]);
        return sample && AUDIO.test(sample) ? sendFile(req, res, sample) : sendJson(res, 404, { error: "file not found" });
      }
      if (parts[1] === "channels" && parts.length === 4) {   // a channel's logo (REELIX/channels/<id>/logo.<ext>)
        const logo = channelLogoFile(root, parts[2], parts[3]);
        return logo ? sendFile(req, res, logo) : sendJson(res, 404, { error: "file not found" });
      }
      if (parts[1] === "docs" && parts.length === 3) {
        const picture = safeJoin(path.join(root, "docs", "images"), parts[2]);
        return picture && IMAGE.test(picture) ? sendFile(req, res, picture) : sendJson(res, 404, { error: "file not found" });
      }
      const base = parts[1] === "videos" ? videosDir : parts[1] === "experiments" ? expDir : parts[1] === "clips" ? path.join(root, "clips") : null;
      const folder = base && parts.length > 3 && !parts[2].includes("/") && parts[2] !== ".." ? safeJoin(base, parts[2]) : null;
      const file = folder && folder !== base ? safeJoin(folder, parts.slice(3).join("/")) : null;
      if (!file) return sendJson(res, 404, { error: "file not found" });
      return sendFile(req, res, file);
    } catch (err) {
      return sendJson(res, 500, { error: String(err?.message || err) });
    }
  };
  return {
    name: "reelix-api",
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}
