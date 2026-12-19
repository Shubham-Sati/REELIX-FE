// Extra jobs on a finished video, started from the app (major improvements 8, 9, 10; 15 Dec 2026). Each runs a REELIX command,
// detached, exactly as a terminal would; REELIX writes every file itself. This file only keeps its own note
// (FE-Reelix/.runs/extra.json + one log per job) and reads what the commands made.
//   thumbs: python3 REELIX/tools/upload_kit.py <video>      thumbnail choices + hashtags / chapters (offline, seconds)
//   dub:    node REELIX/cli/dub.mjs <video> --lang hi        a spoken Hindi version, same picture (Claude + Kokoro)
//   clips:  node REELIX/cli/clips.mjs cut ...                short vertical clips from one of our videos or a YouTube link
// One extra job at a time, and never while a video is being made (Kokoro, whisper and FFmpeg would fight it for memory).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, execFileSync, spawn } from "node:child_process";
import { readJson, readText, exists, dirs, mediaUrl, isDeleted } from "./fsx.js";
import { HttpError, runStatus } from "./runs.js";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUN_DIR = process.env.FE_REELIX_RUNS || path.join(HERE, ".runs");
const STATE = path.join(RUN_DIR, "extra.json");
const KINDS = { thumbs: "Thumbnail choices", dub: "Hindi version", clips: "Clips" };
const YT = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/;
const ENV = () => ({ ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", PYTHONUNBUFFERED: "1", PATH: [process.env.PATH, "/opt/homebrew/bin", "/usr/local/bin", path.join(os.homedir(), ".local", "bin")].filter(Boolean).join(path.delimiter) });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const ageSec = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
const videoDir = (root, id) => { const ok = typeof id === "string" && /^[A-Za-z0-9._-]+$/.test(id) && !id.startsWith("."); const dir = ok ? path.join(root, "videos", id) : null;
  if (!dir || !exists(path.join(dir, "brief.json")) || isDeleted(dir)) throw new HttpError(404, "Video not found."); return dir; };
const clipRules = (root) => readJson(path.join(root, "config", "clips.json")) || { minSourceSec: 60, secPerClip: 30, maxClips: 10, frames: { fill: "Fill the screen", fit: "Show the whole picture" } };
/** The link as REELIX will use it: only the 11-letter video id is kept. */
const cleanLink = (url) => { const m = YT.exec(String(url || "").trim()); if (!m) throw new HttpError(400, "That is not a YouTube video link. Paste a watch, youtu.be or Shorts link."); return `https://www.youtube.com/watch?v=${m[1]}`; };

/** What the extra job is doing: idle | running | finished | failed | stopped. */
export function extraStatus() {
  const job = readJson(STATE);
  if (!job) return { state: "idle" };
  const running = Boolean(job.pid) && alive(job.pid);
  const lines = (readText(job.logFile) || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const prog = [...lines].reverse().map((l) => /^(.+?)\s+(\d+)%$/.exec(l)).find(Boolean);   // the commands print "<what>  42%"
  const base = { kind: job.kind, label: KINDS[job.kind], videoId: job.videoId || null, title: job.title || "", count: job.count || null, startedAt: job.startedAt, elapsedSec: ageSec(job.startedAt) };
  if (running) return { ...base, state: "running", step: prog ? prog[1] : "Starting", pct: prog ? Number(prog[2]) : 0 };
  if (job.stopped) return { ...base, state: "stopped", message: "Stopped. What was finished so far is kept." };
  const last = lines[lines.length - 1] || "";
  const done = prog && Number(prog[2]) === 100 || (job.kind === "thumbs" && /thumbnail choice/.test(lines.join(" ")));
  return done ? { ...base, state: "finished", message: last } : { ...base, state: "failed", message: last || "It ended without a result." };
}

/** Start a job: { kind: "thumbs" | "dub" | "clips", video, url, count, frame }. No shell is involved; every value is checked first. */
export function startExtra(root, input = {}) {
  if (extraStatus().state === "running") throw new HttpError(409, "Another job is still running. Wait for it to end.");
  if (runStatus(root).state === "running") throw new HttpError(409, "A video is being made. Start this when it has finished.");
  const kind = String(input.kind || "");
  if (!KINDS[kind]) throw new HttpError(400, "Unknown job.");
  let cmd, args, videoId = null, title = "", count = null;
  if (kind === "clips") {
    const rules = clipRules(root); count = Number(input.count); const frame = String(input.frame || "fill");
    if (!Number.isInteger(count) || count < 1 || count > rules.maxClips) throw new HttpError(400, `Enter a whole number of clips from 1 to ${rules.maxClips}.`);
    if (!rules.frames[frame]) throw new HttpError(400, "Unknown picture fit.");
    const from = input.video ? (videoId = String(input.video), videoDir(root, videoId), ["--video", videoId]) : ["--url", cleanLink(input.url)];
    title = String(input.title || "").slice(0, 120);
    cmd = process.execPath; args = [path.join(root, "cli", "clips.mjs"), "cut", ...from, "--count", String(count), "--frame", frame];   // the command checks the count against the video's length again
  } else {
    videoId = String(input.video || ""); const dir = videoDir(root, videoId);
    if (!exists(path.join(dir, "final.mp4"))) throw new HttpError(409, "This video is not finished yet.");
    if (kind === "dub") { cmd = process.execPath; args = [path.join(root, "cli", "dub.mjs"), dir, "--lang", "hi"]; }
    else { cmd = "python3"; args = [path.join(root, "tools", "upload_kit.py"), dir]; }
  }
  if (!exists(args[0])) throw new HttpError(500, `reelix was not found at ${args[0]}.`);
  fs.mkdirSync(RUN_DIR, { recursive: true });
  const startedAt = new Date().toISOString();
  const logFile = path.join(RUN_DIR, `${startedAt.replace(/[:.]/g, "-")}-${kind}.log`);
  const fd = fs.openSync(logFile, "a");
  const child = spawn(cmd, args, { cwd: root, detached: true, stdio: ["ignore", fd, fd], env: ENV() });
  child.unref(); fs.closeSync(fd);
  fs.writeFileSync(STATE, JSON.stringify({ pid: child.pid, kind, videoId, title, count, logFile, startedAt }, null, 1));
  return extraStatus();
}

export function stopExtra() {
  const job = readJson(STATE);
  if (!job?.pid || !alive(job.pid)) throw new HttpError(409, "No job is running.");
  fs.writeFileSync(STATE, JSON.stringify({ ...job, stopped: true }, null, 1));
  const signal = (sig) => { try { process.kill(-job.pid, sig); } catch { try { process.kill(job.pid, sig); } catch { /* already gone */ } } };
  signal("SIGTERM"); setTimeout(() => { if (alive(job.pid)) signal("SIGKILL"); }, 4000).unref();
  return { ...extraStatus(), state: "stopped" };
}

export function clearExtra() {
  const job = readJson(STATE);
  if (job?.pid && alive(job.pid)) throw new HttpError(409, "The job is still running.");
  try { fs.unlinkSync(STATE); } catch { /* nothing to clear */ }
  return { state: "idle" };
}

/** Can this source be cut, and into how many clips? { video } is answered here from the file; { url } asks YouTube (REELIX cli/clips.mjs check). */
export function checkClips(root, query) {
  const rules = clipRules(root);
  const args = query.video ? (videoDir(root, String(query.video)), ["--video", String(query.video)]) : ["--url", cleanLink(query.url)];
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [path.join(root, "cli", "clips.mjs"), "check", ...args], { cwd: root, env: ENV(), timeout: 45000 }, (err, stdout) => {
      let out = null; try { out = JSON.parse(String(stdout).trim().split("\n").pop()); } catch { /* not JSON */ }
      if (!out) return reject(new HttpError(502, err?.killed ? "YouTube took too long to answer. Try again." : "The check did not answer."));
      resolve({ ...out, frames: rules.frames });
    });
  });
}

/** Every clips job in REELIX/clips, newest first, with the URLs of its clips. */
export function listClips(root) {
  const base = path.join(root, "clips");
  return dirs(base).map((id) => {
    const job = readJson(path.join(base, id, "job.json")); if (!job) return null;
    const u = (f) => (f && exists(path.join(base, id, f)) ? mediaUrl("clips", id, f) : null);
    // channelId: the channel of OUR video the clips came from (its brief.json; shown in that channel's Clips tab); null for a
    // YouTube link (shown on the Clips page)
    const channelId = job.source?.type === "local" ? readJson(path.join(root, "videos", String(job.source.videoId || ""), "brief.json"))?.channel || "default" : null;
    return { id, state: job.state, startedAt: job.startedAt, seconds: job.seconds || null, asked: job.asked, frame: job.frame, note: job.note || "", message: job.message || "", source: job.source, channelId,
      clips: (job.clips || []).map((c) => ({ ...c, url: u(c.file), posterUrl: u(c.poster), subtitlesUrl: u(c.subtitles) })).filter((c) => c.url) };
  }).filter(Boolean).reverse();
}

/** For one video's page: its thumbnail choices and its dubbed versions. */
export function videoKit(root, id) {
  const dir = path.join(root, "videos", id), u = (rel) => mediaUrl("videos", id, rel);
  const ver = (rel) => { try { return `?v=${Math.round(fs.statSync(path.join(dir, rel)).mtimeMs)}`; } catch { return ""; } };
  const opt = readJson(path.join(dir, "thumbnails", "options.json"));
  const thumbs = opt ? { headline: opt.headline, used: opt.used || 0, framesLooked: opt.framesLooked,
    original: exists(path.join(dir, "thumbnails", "original.png")) ? u("thumbnails/original.png") + ver("thumbnails/original.png") : exists(path.join(dir, "thumbnail.png")) ? u("thumbnail.png") + ver("thumbnail.png") : null,
    options: (opt.options || []).map((o) => ({ n: o.n, at: o.at, score: o.score, url: u(`thumbnails/${o.file}`) + ver(`thumbnails/${o.file}`) })) } : null;
  const rep = readJson(path.join(dir, "dub", "hi", "dub.json"));
  const dubs = exists(path.join(dir, "final.hi.mp4")) ? [{ lang: "hi", label: "Hindi", url: u("final.hi.mp4") + ver("final.hi.mp4"), file: "final.hi.mp4",
    lines: rep?.lines?.length || 0, fasterLines: rep?.fasterLines || 0, overLines: rep?.overLines || 0, worstOverSec: rep?.worstOverSec || 0 }] : [];
  return { thumbs, dubs };
}

/** POST /api/videos/:id/thumbnail { use: 0..3 }: that choice becomes thumbnail.png (0 = the original). REELIX's tool does the copy. */
export function useThumbnail(root, id, body = {}) {
  const dir = videoDir(root, id); const n = Number(body.use);
  if (!Number.isInteger(n) || n < 0 || n > 9) throw new HttpError(400, "Pick one of the choices.");
  try { execFileSync("python3", [path.join(root, "tools", "upload_kit.py"), dir, "--use", String(n)], { cwd: root, env: ENV(), timeout: 20000, stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) { throw new HttpError(409, String(e.stderr || e.message).trim().split("\n").pop().slice(0, 200)); }
  return videoKit(root, id);
}
