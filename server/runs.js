// Starting and watching a REELIX run from the UI. This is the ONLY part of FE-Reelix that is not read-only:
// it starts the same command the terminal does (node REELIX/cli/reelix.mjs <title> --about ... --yes) and can stop it.
// It never writes into REELIX itself; reelix does (two exceptions, only while the run asks: character photos, server/photos.js, and the answer to a script, server/scriptApproval.js). Its own notes (one state file + one log per run) go in FE-Reelix/.runs.
//   - one run at a time (16 GB Mac): refuses while a run, started here or in a terminal, is alive
//   - the run is detached, so it keeps going if the browser tab or `npm run dev` is closed
//   - the laptop is kept awake while it runs (caffeinate)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";
import { readJson, readText, exists, dirs, ls, mediaUrl, safeJoin, isDeleted, DELETED_MARK } from "./fsx.js";
import { videoSteps, PHASES } from "./steps.js";
import { analytics } from "./analytics.js";
import { photoRequest } from "./photos.js";
import { characterRequest, scriptRequest } from "./scriptApproval.js";
import { channelsModule } from "./channels.js";
import { alive } from "./alive.js";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUN_DIR = process.env.FE_REELIX_RUNS || path.join(HERE, ".runs");
const STATE = path.join(RUN_DIR, "current.json");
const RESERVED = ["viral-ideas", "list-ideas", "saved-ideas", "ideas", "help"]; // reelix commands, so not allowed as names
const FORMATS = { short: "Short", video: "Video" };
const ESC = String.fromCharCode(27);
const ANSI = new RegExp(`${ESC}\\[[0-9;]*[A-Za-z]`, "g");

/** Same rule as REELIX/cli/common.mjs: the folder name of a title. */
export const slug = (s) => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const nameOf = (folder) => folder.replace(/^\d{4}-\d{2}-\d{2}-/, "");
const findFolder = (root, name) => dirs(path.join(root, "videos")).filter((f) => nameOf(f) === name && exists(path.join(root, "videos", f, "brief.json"))).pop() || null;

/**
 * A pipeline started outside FE-Reelix (in a terminal). Returns its video folder name, or null.
 * Only a real `node <root>/cli/pipeline.mjs <folder>` process counts, not an editor or a search that merely mentions the file.
 */
function terminalRun(root) {
  const script = path.join(root, "cli", "pipeline.mjs");
  let out = "";
  try { out = execFileSync("pgrep", ["-fl", "cli/pipeline.mjs"], { encoding: "utf8" }); } catch { return null; } // pgrep exits 1 when nothing matches
  for (const line of out.split("\n")) {
    const i = line.indexOf(script);
    if (i < 0 || !/^\d+\s+\S*node$/.test(line.slice(0, i).trim())) continue;
    return path.basename(line.slice(i + script.length).trim()) || "unknown";
  }
  return null;
}

/** The file each pipeline step writes last (`out` in REELIX/cli/pipeline.mjs; null = the step checks its own files). Keep in step. */
const PIPE_OUT = {
  script: "script.json", hindi: "script.hi.json", board: "storyboard.json", "board-check": "board-check-done.json", photos: "photos-done.json",
  "anchor-check": "anchor-review.json", cast: "characters/cast.json", check: "image-check-done.json", voice: "assets/voice.wav",
  captions: "assets/captions.json", music: "assets/music.wav", sfx: "assets/sfx.json", timeline: "project/timeline.json",
  render: "final.mp4", review: "review.json", fix: "review.md", thumb: "thumbnail.png", kit: "thumbnails/options.json", subtitles: "subtitles.hi.srt", dub: "final.hi.mp4", clips: "clips-done.json", memory: "lessons.md",
  // chronicle videos (look "doodle", 20 Dec 2026)
  pace: "assets/pace.json", director: "director-done.json", backgrounds: "bg-paint-done.json", "bg-check": "bg-check-done.json",
  characters: "characters-approved.json", approve: "script-approved.json",   // Puppet 2D (22 Dec 2026); its "director" also writes director-done.json
};

/**
 * A terminal run has no app log (its progress panel goes to the terminal), so build the little the step list needs from the
 * video folder (roadmap 13a, 8 Dec 2026): the running step is the last one whose log file exists, unless its output is already
 * there (then the next step that is not done yet, e.g. the timeline step, which has no log). Its start = when its log was made.
 */
function terminalLog(root, id) {
  const dir = path.join(root, "videos", id);
  const steps = videoSteps(root, id).filter((s) => s.status !== "skipped");
  let at = -1;
  steps.forEach((s, i) => { if (s.log && exists(path.join(dir, "logs", s.log))) at = i; });
  if (at >= 0 && PIPE_OUT[steps[at].key] && exists(path.join(dir, PIPE_OUT[steps[at].key]))) {
    const next = steps.findIndex((s, i) => i > at && s.status !== "done");
    at = next >= 0 ? next : at;
  }
  if (at < 0) at = steps.findIndex((s) => s.status !== "done");
  const cur = steps[at];
  if (!cur) return { marks: [], step: "" };
  let born = null;
  try { born = cur.log ? fs.statSync(path.join(dir, "logs", cur.log)).birthtime : null; } catch { /* no log yet */ }
  const marks = born ? [{ sec: born.getHours() * 3600 + born.getMinutes() * 60 + born.getSeconds(), label: cur.title }] : [];
  return { marks, step: cur.title, waiting: cur.log ? logWait(path.join(dir, "logs", cur.log)) : null };
}

/** Is a terminal run waiting? Its step log's last "### " line says so (REELIX cli/pipeline.mjs): a usage limit
 * ("usage limit on every model: waiting until 7:20pm") or a network error ("... again in 10 min (try 5 of 6)"). */
function logWait(file) {
  const heads = (readText(file) || "").split("\n").filter((l) => l.startsWith("### "));
  const last = heads[heads.length - 1] || "";
  const lim = /usage limit on every model: waiting until ([0-9:]+\s*[ap]m)/i.exec(last);
  if (lim) return { until: lim[1].replace(/\s+/g, "") };
  const net = /network error.*again in (\d+) min \(try (\d+) of (\d+)\)/i.exec(last);
  if (!net) return null;
  let at = null;
  try { at = new Date(fs.statSync(file).mtimeMs + Number(net[1]) * 60000); } catch { return null; }
  if (at < new Date()) return null; // the retry already started
  return { until: `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`, network: `try ${net[2]} of ${net[3]}` };
}

/** The look tree for the Create dialog, straight from REELIX/config (so a new look shows up without a frontend change). */
export function createOptions(root) {
  const looks = readJson(path.join(root, "config", "looks.json")) || {};
  const formats = readJson(path.join(root, "config", "formats.json")) || {};
  const videosDir = path.join(root, "videos");
  const folders = dirs(videosDir).reverse(); // newest first (deleted ones too: their names stay taken, as reelix would continue that folder)
  const briefs = folders.map((id) => ({ id, brief: readJson(path.join(videosDir, id, "brief.json")), done: exists(path.join(videosDir, id, "final.mp4")) && exists(path.join(videosDir, id, "lessons.md")) })).filter((v) => v.brief);

  const preview = (look, style) => {
    const finished = briefs.filter((v) => v.done && !isDeleted(path.join(videosDir, v.id)) && (v.brief.look || "painted") === look);
    const hit = finished.find((v) => v.brief.style === style) || finished[0];
    if (hit) return { kind: "video", url: mediaUrl("videos", hit.id, "final.mp4"), poster: exists(path.join(videosDir, hit.id, "thumbnail.png")) ? mediaUrl("videos", hit.id, "thumbnail.png") : null, title: hit.brief.title || hit.id };
    const gif = ls(path.join(root, "docs", "images"), new RegExp(`^${look}\\.(gif|png|jpg)$`, "i"))[0];
    return gif ? { kind: "image", url: `/media/docs/${encodeURIComponent(gif)}`, title: "sample from the README" } : null;
  };

  const lookList = Object.entries(looks).filter(([k]) => !k.startsWith("_"));
  const styles = Object.entries(formats.styles || {}).map(([styleId, s]) => ({
    id: styleId, label: s.label, formats: s.formats || null,   // a style made only for some formats (chronicle: Shorts and videos since 22 Dec 2026)
    dims: Object.entries(looks._dims || {}).map(([dimId, d]) => ({
      id: dimId, label: d.label, hint: d.hint || "",
      looks: lookList.filter(([, l]) => l.dim === dimId && (l.styles || Object.keys(formats.styles)).includes(styleId))
        .sort(([, x], [, y]) => (x.planned ? 1 : 0) - (y.planned ? 1 : 0) || (y.best === styleId ? 1 : 0) - (x.best === styleId ? 1 : 0))
        .map(([id, l]) => ({ id, label: l.label, hint: l.hint || "", voice: l.voice || null, narrator: l.narrator || null, planned: Boolean(l.planned), best: l.best === styleId, preview: l.planned ? null : preview(id, styleId) })),
    })).filter((d) => d.looks.length),
  }));

  return {
    clipRules: (({ minSourceSec, secPerClip, maxClips, autoCount }) => ({ minSourceSec, secPerClip, maxClips, autoCount }))(readJson(path.join(root, "config", "clips.json")) || { minSourceSec: 60, secPerClip: 30, maxClips: 10, autoCount: 3 }),   // how many clips a length can give (create dialog)
    formats: Object.fromEntries(Object.keys(FORMATS).filter((f) => formats[f]).map((f) => [f, { label: FORMATS[f], width: formats[f].width, height: formats[f].height, targetSec: formats[f].targetSec,
      // the lengths REELIX offers for this format (first = default). Only a video may also take its own length.
      lengths: Object.entries(formats[f].lengths || {}).map(([id, l]) => ({ id, sec: l.sec, label: l.label, hint: l.hint || "" })), custom: f === "video" }])),
    styles,
    names: Object.fromEntries(briefs.map((v) => [nameOf(v.id), v.done ? "finished" : "started"])),
    reserved: RESERVED,
    voiceSampleLines: (readJson(path.join(root, "config", "voices.json")) || {}).sampleLines || [],   // what every sample says
    // voice choices (REELIX/config/voices.json) with a sample to listen to; the first one is the default
    voices: (() => { const vc = readJson(path.join(root, "config", "voices.json")) || { engines: {} };
      return Object.entries(vc.engines || {}).map(([id, e]) => ({ id, label: e.label, short: e.short || e.label, hint: e.hint || "", default: id === vc.default, secPerLine: e.secPerLine || 3,
        sample: e.sample && exists(path.join(root, e.sample)) ? `/media/voices/${encodeURIComponent(path.basename(e.sample))}` : null,
        // every voice this engine can speak with (22 Dec 2026, the user): Qwen narrators, or the Kokoro voices for classic and
        // chatterbox; feel = the 4 sampleLines (warm, excited, sad, curious) in that voice (REELIX tools/voice_samples.py), null if not made
        narrators: (id === "qwen" ? (e.narrators || []).filter((n) => exists(path.join(root, n.clip))).map((n) => {
          const [name, accent = ""] = n.label.split(" · "); const acc = accent.replace(/ accent$/, "");
          return { id: n.id, name, label: n.label, gender: n.gender, accent: acc.charAt(0).toUpperCase() + acc.slice(1), design: n.design, from: n.from,
            sample: `/media/narrators/${encodeURIComponent(path.basename(n.clip))}` }; })   // its first clip: played until its 4 lines are made
          : (vc.kokoroVoices || []).map((k) => ({ id: k.id, name: k.name, label: `${k.name} · ${k.accent}`, gender: k.gender, accent: k.accent })))
          .map((n) => ({ ...n, feel: (vc.sampleLines || []).map((_, i) => exists(path.join(root, "library", "voices", "feel", id, n.id, `${i + 1}.mp3`)) ? `/media/feel/${id}/${encodeURIComponent(n.id)}/${i + 1}.mp3` : null) })) })); })(),
    // countries a channel can be made for (REELIX/config/markets.json, 21 Dec 2026): units, spelling, accent, trends follow it
    markets: ((readJson(path.join(root, "config", "markets.json")) || {}).markets || []).map((m) => ({ id: m.id, label: m.label, units: m.units, spelling: m.spelling,
      accent: m.accent, uploadTime: m.uploadTime, hindiAudio: m.hindiAudio === true })),
    // music moods a channel can pick (REELIX/config/music-moods.json), each with a sample to listen to (channel form)
    musicMoods: ((readJson(path.join(root, "config", "music-moods.json")) || {}).moods || []).map((m) => ({ id: m.id, label: m.label, about: m.about || "",
      sample: exists(path.join(root, "library", "music", "samples", `${m.id}.mp3`)) ? `/media/music/${encodeURIComponent(m.id)}.mp3` : null })),
  };
}

// Seconds each step usually takes: the same numbers as "est" in REELIX/cli/pipeline.mjs. Only used to show how far a step is.
const EST = { script: 240, hindi: 150, board: 120, photos: 30, heroes: 120, anchors: 240, "anchor-check": 120, cast: 90, images: 300, check: 240, layers: 15, voice: 90, captions: 30,
  music: 180, sfx: 90, motion: 1800, build3d: 300, timeline: 5, render: 150, review: 240, fix: 300, thumb: 150, kit: 15, dub: 400, clips: 150, memory: 120,
  pace: 15, director: 600, backgrounds: 3700, "bg-check": 2400 };   // chronicle (doodle) steps, for a 10-minute video
const GROW = { script: 0.25, board: 0.5, anchors: 0.2, images: 0.6, check: 0.6, layers: 0.6, voice: 1, captions: 1, music: 0.5, sfx: 0.4, build3d: 0.6, render: 1, review: 0.3, fix: 0.5 };
/** 45 -> "45s", 725 -> "12m 05s", 19337 -> "5h 22m" (from an hour up, seconds are dropped). */
const fmtDur = (sec) => {
  const s = Math.max(0, Math.round(sec));
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`;
  const m = Math.floor(s / 60);
  return m ? `${m}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
};
/** The pipeline prints its time left as "322m 17s" (or "45s"): show it our way, with hours. Anything else is left as it is. */
const tidyLeft = (text) => {
  const m = /^(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/.exec(String(text || "").trim());
  return m && (m[1] || m[2] || m[3]) ? fmtDur(Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : text;
};
const daySec = (hms) => { const [h, m, sec] = hms.split(":").map(Number); return h * 3600 + m * 60 + sec; };

function parseLog(text) {
  const lines = (text || "").replace(ANSI, "").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
  let pct = null, left = "", step = "", others = [];
  const marks = []; // every progress line: when, and which step was running
  for (const l of lines) {
    const m = /^\[(\d\d:\d\d:\d\d)\] (\d+)% · ~(.+?) left · (.+)$/.exec(l);
    if (!m) continue;
    // REELIX Phase 2 experiment (brief "parallel"): several steps run at once, printed as "main step ‖ other step ‖ ..."
    const labels = m[4] === "—" ? [] : m[4].split(" ‖ ");
    pct = Number(m[2]); left = tidyLeft(m[3]); step = labels[0] || ""; others = labels.slice(1);
    for (const label of labels) marks.push({ sec: daySec(m[1]), label });
  }
  // "... (waiting for the Claude usage limit to reset at 1:30am, then it carries on by itself)": the run is alive but paused
  const w = /\s*\(waiting for the Claude usage limit to reset at ([0-9:]+\s*[ap]m)[^)]*\)\s*$/i.exec(step);
  const waiting = w ? { until: w[1].replace(/\s+/g, "") } : null;
  if (w) step = step.slice(0, w.index);
  // "... (waiting for your photos, carries on by itself at 14:32)": the photos step waits for the user's uploads (server/photos.js)
  const p = /\s*\(waiting for your photos, carries on by itself at (\d\d:\d\d)[^)]*\)\s*$/.exec(waiting ? "" : step);
  if (p) step = step.slice(0, p.index);
  // "You approve the script (waiting for you to approve the script)": Puppet 2D waits here with no timer (server/scriptApproval.js)
  const ok = /\s*\(waiting for you to approve the (script|characters)\)\s*$/.exec(waiting || p ? "" : step);
  if (ok) step = step.slice(0, ok.index);
  const failed = lines.find((l) => / failed: /.test(l));
  return { pct, left, step, others, waiting: waiting || (p ? { until: p[1], photos: true } : ok ? { until: "", [ok[1]]: true } : null), marks, done: lines.some((l) => l.includes("✔ Done")), already: lines.some((l) => l.includes("This video is finished")), failed: failed ? failed.trim() : "", tail: lines.slice(-16) };
}

// The numbers per video from server/analytics.js, kept for a minute (the run status is asked for every few seconds).
let measuredCache = { at: 0, root: "", videos: [] };
function measured(root) {
  if (measuredCache.root !== root || Date.now() - measuredCache.at > 60000) measuredCache = { at: Date.now(), root, videos: analytics(root).videos };
  return measuredCache.videos;
}

/**
 * Usual seconds per step for THIS video. Where finished 30-second Shorts of the same look exist, their real average is
 * used instead of the pipeline's guess (the guesses are far too high for some steps, e.g. render). Then stretched for a
 * longer video the same way REELIX/cli/pipeline.mjs does it (LONG and GROW there).
 */
function usualSeconds(root, id, brief, need, moving) {
  const long = Math.max(1, (brief.targetSec || 30) / 30);
  const like = measured(root).filter((v) => v.id !== id && v.finished && !v.interrupted && v.look === (brief.look || "painted") && v.targetSec <= 30);
  const out = {};
  for (const k of Object.keys(EST)) {
    const times = like.map((v) => v.steps.find((x) => x.key === k)?.min).filter((m) => m > 0);
    const base = times.length ? (times.reduce((n, m) => n + m, 0) / times.length) * 60 : EST[k];
    out[k] = Math.round(base * (1 + (long - 1) * (GROW[k] || 0)));
  }
  if (brief.look === "puppet2d" && !like.length) {   // REELIX cli/pipeline.mjs PUPPET_ITEMS: guesses for a 90 s Short
    const len = Math.max(0.5, (brief.targetSec || 90) / 90);
    Object.assign(out, { script: 240, approve: 5, characters: 5, voice: Math.round(170 * len), captions: 10, director: Math.round(1500 * len ** 0.7), render: Math.round(150 * len), review: Math.round(420 * len ** 0.6), fix: Math.round(600 * len ** 0.7), thumb: 200, subtitles: 90 });
  }
  if (brief.pictures === false && need) out.build3d = need * 140; // Lego: about 2.3 minutes per shot, measured on a real run
  if (moving) out.motion = Math.max(out.motion, moving * 820); // Wan: about 14 minutes per moving shot
  return out;
}

/**
 * Step list for the progress panel, like the panel in the terminal: every step with its state (done / running / paused /
 * waiting / skipped), how far it is in percent, and a time (took, time left, or the usual time for a step still waiting).
 *  - "paused" = the step is the current one, but the run is waiting for the Claude usage limit to reset.
 *  - The percent of the current step is counted from the FILES it has written where that is possible (shots built,
 *    pictures drawn, clips made), not from the clock, so waiting never looks like progress.
 * Each step also carries sec (usual seconds), tookSec and frac (0-1) for the overall numbers in runStatus.
 */
function runSteps(root, id, running, log) {
  if (!id) return [];
  const dir = path.join(root, "videos", id);
  // "Voiceover (Kokoro)" = "Voiceover (Qwen3-TTS)". Everything from the first "(" goes, so live details with brackets inside
  // ("Animate shots (Wan AI motion) (reading 24 motion prompt(s))") still match their step.
  const key = (t) => t.toLowerCase().replace(/\s*\(.*$/, "").trim().slice(0, 18);
  const steps = videoSteps(root, id).map((s) => ({ key: s.key, n: s.n, title: s.title, phase: s.phase, status: s.status, tool: s.tool, summary: s.summary, outputs: s.outputs }));
  const brief = readJson(path.join(dir, "brief.json")) || {};
  const shots = (readJson(path.join(dir, "storyboard.json"))?.scenes || []).flatMap((sc) => sc.shots || []);
  const moving = shots.filter((sh) => sh.move).length;
  const need3d = brief.pictures === false ? shots.filter((sh) => sh.engine !== "kinetic").length : shots.filter((sh) => sh.engine === "custom").length;
  const est = usualSeconds(root, id, brief, need3d, moving);
  const files = (rel, re) => ls(path.join(dir, rel), re).length;
  // what the current step has really made so far: [made, of, what]. Only the steps that write one file per item.
  const made = {
    build3d: () => (need3d ? [files("project/custom", /^S\d+_\d+\.tsx$/i), need3d, "shots built"] : null),
    images: () => (shots.length ? [files("assets/images", /^s\d+_\d+\.(png|jpe?g|webp)$/i), shots.length, "pictures drawn"] : null),
    motion: () => (moving ? [files("assets/clips/raw", /\.mp4$/i), moving, "clips animated"] : null),
  };
  const fromFiles = Object.fromEntries((measured(root).find((v) => v.id === id)?.steps || []).map((x) => [x.key, x.min * 60])); // seconds each finished step took

  // when each step was first seen in the log (the pipeline prints a line the moment a step starts)
  const seen = [];
  let day = 0, prev = -1;
  for (const m of log.marks) {
    let sec = m.sec + day;
    if (sec < prev) { day += 86400; sec += 86400; } // the run went past midnight
    prev = sec;
    const st = steps.find((x) => key(x.title) === key(m.label));
    if (!st) continue;
    let entry = seen.find((e) => e.key === st.key);
    if (!entry) { entry = { key: st.key, first: sec }; seen.push(entry); }
    entry.last = sec;
    const part = /\((\d+)\s*\/\s*(\d+)[^()]*\)\s*$/.exec(m.label); // "(3/7)" at the end = a real count
    if (part && Number(part[2])) entry.frac = Math.min(1, Number(part[1]) / Number(part[2]));
  }
  const d = new Date();
  let now = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  while (prev >= 0 && now < prev) now += 86400;

  const paused = running && Boolean(log.waiting);
  const at = running && log.step ? steps.findIndex((x) => key(x.title) === key(log.step)) : -1;
  const also = running ? (log.others || []).map((o) => steps.findIndex((x) => key(x.title) === key(o))).filter((i) => i >= 0) : []; // steps running next to the main one
  return steps.map((st, i) => {
    let status = st.status;
    if (running) status = i === at || also.includes(i) ? (paused ? "paused" : "running") : at >= 0 && i > at && status !== "skipped" ? "waiting" : at < 0 && status === "missing" ? "waiting" : status;
    const mark = seen.find((e) => e.key === st.key);
    const next = mark ? seen[seen.indexOf(mark) + 1] : null;
    const usual = est[st.key] || 0;
    const base = { ...st, status, sec: usual, usual: usual ? fmtDur(usual) : "" };
    if (status === "running" || status === "paused") {
      const elapsed = mark ? now - mark.first : 0;
      const count = made[st.key]?.();
      // real progress first: files written, then a count the pipeline printed ("3/7"). Only without both, the clock.
      const frac = count ? Math.min(1, count[0] / count[1]) : mark?.frac != null ? mark.frac : paused ? 0 : Math.min(0.95, usual ? elapsed / usual : 0);
      const left = count || mark?.frac == null ? Math.max(0, usual * (1 - frac)) : (elapsed * (1 - frac)) / Math.max(frac, 0.01);
      return { ...base, frac, pct: Math.round(frac * 100), summary: count ? `${count[0]} of ${count[1]} ${count[2]}` : st.summary,
        time: paused ? (log.waiting.script ? "waiting for you to read it" : log.waiting.characters ? "waiting for you to look at them" : log.waiting.network ? `no internet, trying again at ${log.waiting.until} (${log.waiting.network})` : `paused until ${log.waiting.until}`) : left > 0 ? `about ${fmtDur(left)} left` : "working", elapsed: paused ? "" : fmtDur(elapsed) };
    }
    const took = mark && next ? next.first - mark.first : mark && !running ? mark.last - mark.first : fromFiles[st.key] || 0;
    if (mark && next && status === "missing") status = "done"; // the pipeline moved on from it, so it ran
    if (status === "done") return { ...base, status, frac: 1, tookSec: took, pct: 100, time: took > 0 ? `took ${fmtDur(took)}` : "" };
    if (status === "waiting") return { ...base, frac: 0, pct: 0, time: usual ? `usually ${fmtDur(usual)}` : "" };
    // not made yet (for example a stopped run): keep the part that IS on disk, e.g. 40 of 106 shots = 38%
    const part = status === "missing" ? made[st.key]?.() : null;
    const frac = part ? Math.min(1, part[0] / part[1]) : 0;
    return { ...base, frac, pct: status === "skipped" ? null : Math.round(frac * 100), time: status === "missing" && usual ? `usually ${fmtDur(usual)}` : "" };
  });
}

/** A step label from the run log, with the app's title for that step (same words before any brackets) and the log's last bracket kept. */
function titled(label, steps) {
  if (!label) return label;
  const k = (t) => t.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim().slice(0, 18);
  const st = steps.find((x) => k(x.title) === k(label)); if (!st) return label;
  const detail = /\(([^()]*)\)\s*$/.exec(label.slice(st.title.replace(/\s*\([^)]*\)/g, "").length));
  return detail && !st.title.endsWith(`(${detail[1]})`) ? `${st.title} (${detail[1]})` : st.title;
}

/** What is happening now: idle | running | finished | failed | stopped. */
export function runStatus(root) {
  const run = readJson(STATE);
  const isAlive = Boolean(run?.pid) && alive(run.pid);
  if (!isAlive) {
    const outside = terminalRun(root);
    if (outside) {
      const here = exists(path.join(root, "videos", outside)), script = here ? scriptRequest(root, outside) : null, characters = here ? characterRequest(root, outside) : null;   // Puppet 2D: both can be approved here too
      const wait = script ? { until: "", script: true } : characters ? { until: "", characters: true } : null;
      return { state: "running", external: true, id: outside, script, characters, waiting: wait, channel: readJson(path.join(root, "videos", outside, "brief.json"))?.channel || "default", name: nameOf(outside), title: nameOf(outside).replace(/-/g, " "), pct: null, left: "", step: "", tail: [],
        message: "This video was started in a terminal. Its progress is shown there.", phases: PHASES, folder: path.join(root, "videos", outside), steps: runSteps(root, here ? outside : null, true, here ? { ...terminalLog(root, outside), ...(wait ? { waiting: wait } : {}) } : { marks: [], step: "" }) };
    }
  }
  if (!run) return { state: "idle" };
  const log = parseLog(readText(run.logFile));
  const id = findFolder(root, run.name);
  // a run stopped or broken here but finished later (Continue from a terminal): the folder is the truth. Same rule as
  // REELIX cli/reelix.mjs: final.mp4 AND lessons.md (the last step) = every step ran.
  const madeAll = Boolean(id) && exists(path.join(root, "videos", id, "final.mp4")) && exists(path.join(root, "videos", id, "lessons.md"));
  const state = isAlive ? "running" : log.done || log.already || madeAll ? "finished" : run.stopped ? "stopped" : "failed";
  const message = state === "failed" ? log.failed || log.tail[log.tail.length - 1] || "The run ended without finishing." : state === "stopped" ? "Stopped. Finished steps are kept, so it can be continued."
    : log.already ? "This video was already finished." : "";
  const steps = runSteps(root, id, state === "running", log);
  // Overall progress from work, not from the clock: time the finished steps really took, against what is still to do.
  // (The pipeline's own percent counts every second of a step as progress, also while it waits for a usage limit.)
  const live = steps.filter((x) => x.status !== "skipped");
  const doneSec = live.reduce((n, x) => n + (x.status === "done" ? x.tookSec || x.sec : (x.frac || 0) * x.sec), 0);
  const leftSec = live.reduce((n, x) => n + (x.status === "done" ? 0 : (1 - (x.frac || 0)) * x.sec), 0);
  const worked = live.length && doneSec + leftSec > 0;
  const waiting = state === "running" ? log.waiting : null;
  return {
    state, external: false, id, name: run.name, title: run.title,
    channel: run.channel || (id && readJson(path.join(root, "videos", id, "brief.json"))?.channel) || "default",   // the channel it is made for about: run.about || "", format: run.format, style: run.style, look: run.look, startedAt: run.startedAt,
    pct: state === "finished" ? 100 : worked ? Math.min(99, Math.round((doneSec / (doneSec + leftSec)) * 100)) : log.pct,
    left: state === "finished" ? "" : worked ? fmtDur(leftSec) : state === "running" ? log.left : "",
    waiting, // { until: "1:30am" } while the run waits for the Claude usage limit, else null
    // the step's own title (e.g. "Voiceover (Qwen3-TTS)") instead of the pipeline's label, plus the detail the pipeline printed in brackets
    step: state === "running" ? titled(log.step, steps) : "", others: state === "running" ? (log.others || []).map((o) => titled(o, steps)) : [], message, tail: log.tail,
    folder: id ? path.join(root, "videos", id) : "", phases: PHASES, steps,
    script: state === "running" ? scriptRequest(root, id) : null,   // a Puppet 2D run waits for the script to be approved
    characters: state === "running" ? characterRequest(root, id) : null,   // and for its new characters
    photos: state === "running" ? photoRequest(root, id) : null,   // the run waits for character photos: { until, max, characters }
  };
}

/** The channel a new video is made for (POST /api/run "channel"; none or "default" = the Default channel: null here). */
async function channelFor(root, id) {
  if (id == null || id === "" || id === "default") return null;
  const ch = (await channelsModule(root)).getChannel(root, String(id));
  if (!ch) throw new HttpError(400, "That channel was not found. Pick another channel at the top.");
  return ch;
}

function validateNew(root, input, channel = null) {
  const options = createOptions(root);
  const title = String(input.title || "").trim().replace(/^-+/, "").replace(/\s+/g, " ");
  const about = String(input.about || "").trim().replace(/\s+/g, " ");
  // an idea brings its own folder name (so `reelix list-ideas` knows the idea was made); otherwise the name comes from the title
  const given = typeof input.name === "string" ? input.name : "";
  if (given && (given !== slug(given) || given.length > 80)) throw new HttpError(400, "That idea name is not valid.");
  const name = given || slug(title);
  if (name.length < 3 || slug(title).length < 3) throw new HttpError(400, "Write a title of at least 3 letters.");
  if (title.length > 90) throw new HttpError(400, "Keep the title under 90 characters.");
  if (RESERVED.includes(name)) throw new HttpError(400, `"${name}" is a reelix command, so it cannot be a video name.`);
  if (options.names[name]) throw new HttpError(409, options.names[name] === "finished" ? `A finished video is already named "${name}". Try "${name}-2".` : `A video named "${name}" was started and not finished. Open it and press Continue.`);
  if (about.length < 5) throw new HttpError(400, "Write a sentence about the video.");
  if (about.length > 900) throw new HttpError(400, "Keep the description under 900 characters.");
  const format = options.formats[input.format];
  if (!format) throw new HttpError(400, "Pick Short or Video.");
  // length: one of the format's presets, or for a video its own number of seconds. Empty = REELIX's default.
  let length = "";
  if (input.length != null && input.length !== "") {
    const preset = format.lengths.find((l) => l.id === String(input.length));
    const sec = Math.round(Number(input.length));
    if (preset) length = preset.id;
    else if (format.custom && Number.isFinite(sec) && sec >= format.targetSec[0] && sec <= format.targetSec[1]) length = `${sec}s`;
    else throw new HttpError(400, format.custom ? `A video can be ${format.targetSec[0] / 60} to ${format.targetSec[1] / 60} minutes long.` : `A Short can be ${format.lengths.map((l) => l.sec).join(", ")} seconds long.`);
  }
  const style = options.styles.find((s) => s.id === input.style);
  const look = style?.dims.flatMap((d) => d.looks).find((l) => l.id === input.look);
  if (!style || !look) throw new HttpError(400, "Pick a style and a look from the tree.");
  if (look.planned) throw new HttpError(400, `${look.label} is planned and cannot be used yet.`);
  const captions = input.captions === true;   // word captions drawn on the video: off unless ticked (REELIX default)
  const music = input.music !== false;         // background music: on unless switched off (REELIX default)
  // clips from the finished video: none unless asked for (REELIX default). The number must be possible for the chosen length.
  let clips = 0;
  if (input.clips != null && input.clips !== "" && Number(input.clips) !== 0) {
    const C = options.clipRules, sec = format.lengths.find((l) => l.id === length)?.sec || parseInt(length, 10) || format.lengths[0]?.sec || 0;
    const max = sec >= C.minSourceSec ? Math.min(C.maxClips, Math.floor(sec / C.secPerClip)) : 0;
    clips = Number(input.clips);
    if (input.format !== "video") throw new HttpError(400, "Clips are cut from videos only, not from Shorts.");
    if (!max) throw new HttpError(400, `A video of ${sec} seconds is too short to cut clips from (it needs ${C.minSourceSec} seconds). Switch clips off.`);
    if (!Number.isInteger(clips) || clips < 1 || clips > max) throw new HttpError(400, `This length can give 1 to ${max} clips.`);
  }
  const voices = Object.keys((readJson(path.join(root, "config", "voices.json")) || {}).engines || {});
  const voice = voices.includes(input.voice) ? input.voice : null;   // null = REELIX's default voice
  // the narrator voice (21 Dec 2026 Qwen, 22 Dec Kokoro for classic/chatterbox); null = the script writer picks (REELIX --narrator)
  const vcfg = readJson(path.join(root, "config", "voices.json")) || {};
  const narrators = (voice === "qwen" ? vcfg.engines?.qwen?.narrators || [] : voice ? vcfg.kokoroVoices || [] : []).map((n) => n.id);
  const narrator = narrators.includes(input.narrator) ? input.narrator : null;
  // a channel: --channel (its style, look and voice are already in the picks above; length, music and captions are this video's own)
  const ch = channel ? ["--channel", channel.id] : [];
  const hindi = input.hindi === true;   // Hindi audio version: off unless asked for (the user, 20 Dec 2026); a Hindi channel gets it anyway (reelix)
  return { title, about, name, format: input.format, length, style: style.id, look: look.id, captions, music, clips, voice, narrator, hindi, channel: channel?.id || "default", args: [given || title, "--about", about, "--format", input.format, "--style", style.id, "--look", look.id, ...(length ? ["--length", length] : []), ...(captions ? ["--captions"] : []), ...(music ? [] : ["--no-music"]), ...(clips ? ["--clips", String(clips)] : []), ...(voice ? ["--voice", voice] : []), ...(narrator ? ["--narrator", narrator] : []), ...(hindi ? [] : ["--no-hindi"]), ...ch, "--yes"] };
}

function validateContinue(root, id) {
  const videosDir = path.join(root, "videos");
  const dir = typeof id === "string" && !id.includes("/") ? safeJoin(videosDir, id) : null;
  const brief = dir && dir !== videosDir ? readJson(path.join(dir, "brief.json")) : null;
  if (!brief) throw new HttpError(404, "That video folder was not found.");
  if (isDeleted(dir)) throw new HttpError(409, "This video was deleted from the app.");
  if (exists(path.join(dir, "final.mp4")) && exists(path.join(dir, "lessons.md"))) throw new HttpError(409, "This video is already finished.");
  const name = brief.name || nameOf(id);
  return { title: brief.title || name, about: brief.about || "", name, format: brief.format, style: brief.style, look: brief.look, args: [name], continued: true };
}

/** Delete a video from the app: writes deleted.json in its folder. Nothing is removed: the folder and every file stay in REELIX/videos,
 *  only the app stops showing it (library, analytics, ideas, look previews). A video that is being made cannot be deleted. */
export function deleteVideo(root, id) {
  const videosDir = path.join(root, "videos");
  const dir = typeof id === "string" && id && !id.includes("/") ? safeJoin(videosDir, id) : null;
  if (!dir || dir === videosDir || !readJson(path.join(dir, "brief.json"))) throw new HttpError(404, "That video folder was not found.");
  const run = runStatus(root);
  if (run.state === "running" && run.id === id) throw new HttpError(409, "This video is being made right now. Stop it first, then delete it.");
  if (!isDeleted(dir)) fs.writeFileSync(path.join(dir, DELETED_MARK), JSON.stringify({ deleted: true, at: new Date().toISOString(),
    about: "Deleted from FE-Reelix: the app no longer shows this video. Nothing was removed. Delete this file to show it again." }, null, 1));
  return { ok: true, id };
}

/**
 * A video started from an idea card: tell idea-scout which idea was picked (roadmap #29). REELIX writes the line itself
 * (node REELIX/cli/save-pick.mjs <idea-name>, the same line as a pick in `reelix viral-ideas`); the app only runs it.
 * A failed save is written to the run's log and never stops the video.
 */
function savePick(root, idea, logFile) {
  if (typeof idea !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(idea) || idea.length > 80) return;
  const cli = path.join(root, "cli", "save-pick.mjs");
  if (!exists(cli)) return;
  try { execFileSync(process.execPath, [cli, idea], { cwd: root, timeout: 15000, stdio: "ignore" }); }
  catch { fs.appendFileSync(logFile, `(FE-Reelix: could not save the pick "${idea}" for idea-scout)\n`); }
}

/** Start making a video (or continue a stopped one). Arguments go straight to node as a list: no shell is involved. */
export async function startRun(root, input = {}) {
  if (runStatus(root).state === "running") throw new HttpError(409, "A video is already being made. This Mac makes one at a time.");
  const cli = path.join(root, "cli", "reelix.mjs");
  if (!exists(cli)) throw new HttpError(500, `reelix was not found at ${cli}.`);
  const channel = input.continueId ? null : await channelFor(root, input.channel);
  const { args, ...job } = input.continueId ? validateContinue(root, input.continueId) : validateNew(root, input, channel);

  fs.mkdirSync(RUN_DIR, { recursive: true });
  const logFile = path.join(RUN_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}-${job.name}.log`);
  const fd = fs.openSync(logFile, "a");
  // REELIX_ASK_PHOTOS: the pipeline's photos step waits for uploads from this app (a terminal run never waits)
  const env = { ...process.env, REELIX_ASK_PHOTOS: "1", NO_COLOR: "1", FORCE_COLOR: "0", PATH: [process.env.PATH, "/opt/homebrew/bin", "/usr/local/bin", path.join(os.homedir(), ".local", "bin")].filter(Boolean).join(path.delimiter) };
  const awake = exists("/usr/bin/caffeinate");
  const child = spawn(awake ? "/usr/bin/caffeinate" : process.execPath, awake ? ["-dims", process.execPath, cli, ...args] : [cli, ...args],
    { cwd: root, detached: true, stdio: ["ignore", fd, fd], env });
  child.unref();
  fs.closeSync(fd);
  fs.writeFileSync(STATE, JSON.stringify({ ...job, pid: child.pid, logFile, startedAt: new Date().toISOString() }, null, 1));
  if (!input.continueId) savePick(root, input.fromIdea, logFile);
  return runStatus(root);
}

/** Stop the run started here (the whole process group: reelix, the pipeline and the tool it is running). */
export function stopRun(root) {
  const run = readJson(STATE);
  if (!run?.pid || !alive(run.pid)) throw new HttpError(409, terminalRun(root) ? "This run was started in a terminal. Stop it there with Ctrl-C." : "Nothing is running.");
  fs.writeFileSync(STATE, JSON.stringify({ ...run, stopped: true }, null, 1));
  const signal = (sig) => { try { process.kill(-run.pid, sig); } catch { try { process.kill(run.pid, sig); } catch { /* already gone */ } } };
  signal("SIGTERM");
  setTimeout(() => { if (alive(run.pid)) signal("SIGKILL"); }, 4000).unref();
  return { ...runStatus(root), state: "stopped", step: "", left: "" };
}

/** Forget the last run's result (only when nothing is running). The video folder and the log stay. */
export function clearRun(root) {
  const run = readJson(STATE);
  if (run?.pid && alive(run.pid)) throw new HttpError(409, "A video is still being made.");
  try { fs.unlinkSync(STATE); } catch { /* nothing to clear */ }
  return runStatus(root);
}
