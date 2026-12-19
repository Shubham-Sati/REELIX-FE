// Numbers for the Analytics page, worked out from every video folder. Read-only.
// Times come from FILE TIMES: a step's log is last written when the step ends, so a step took (its log time - the log before it).
// That is approximate. A gap that is far too long for the step (the Mac slept, the run stopped, a usage limit) is not counted
// as work: it goes into waitMin and the video is marked "interrupted", so averages can leave it out.
import fs from "node:fs";
import path from "node:path";
import { readJson, readText, exists, stat, dateOf, liveVideoDirs } from "./fsx.js";

// log file -> pipeline step key (the same keys as server/steps.js)
const LOG_STEP = {
  "1-script.log": "script", "2-storyboard.log": "board", "3-heroes.log": "heroes", "4a-anchors.log": "anchors", "4c-cast.log": "cast",
  "3-images.log": "images", "4-image-check.log": "check", "4b-layers.log": "layers", "5-voice.log": "voice", "6-captions.log": "captions",
  "7-music.log": "music", "7b-sfx.log": "sfx", "8a-motion.log": "motion", "8b-build3d.log": "build3d", "9-render.log": "render",
  "10-review.log": "review", "10b-fix.log": "fix", "11-thumbnail.log": "thumb", "12-memory.log": "memory",
};
export const STEP_NAMES = {
  script: "Research + script", board: "Storyboard", heroes: "Hero pictures", anchors: "Anchor frames", cast: "Cut out characters", images: "Draw pictures",
  check: "Check pictures", layers: "Cut out layers", voice: "Voiceover", captions: "Captions", music: "Music", sfx: "Sound effects", motion: "Animate (Wan)",
  build3d: "Build 3D shots", render: "Render", review: "Review", fix: "Fixes + re-render", thumb: "Thumbnail", memory: "Lessons",
};

function videoNumbers(root, id) {
  const dir = path.join(root, "videos", id);
  const brief = readJson(path.join(dir, "brief.json"));
  if (!brief) return null;
  const script = readJson(path.join(dir, "script.json"));
  const board = readJson(path.join(dir, "storyboard.json"));
  const review = readJson(path.join(dir, "review.json"));
  const timeline = readJson(path.join(dir, "project", "timeline.json"));
  const after = /score:\s*\**\s*([\d.]+)/i.exec(readText(path.join(dir, "review.md")) || "");
  const final = stat(path.join(dir, "final.mp4"));
  const shots = (board?.scenes || []).reduce((n, sc) => n + (sc.shots?.length || 0), 0);
  const moving = (board?.scenes || []).flatMap((sc) => sc.shots || []).filter((sh) => sh.move).length;
  const research = readText(path.join(dir, "research.md")) || "";

  // step times from the log files
  const logs = [];
  try {
    for (const f of fs.readdirSync(path.join(dir, "logs"))) if (LOG_STEP[f]) logs.push({ key: LOG_STEP[f], t: stat(path.join(dir, "logs", f))?.mtimeMs || 0 });
  } catch { /* no logs folder */ }
  logs.sort((a, b) => a.t - b.t);
  let prev = stat(path.join(dir, "brief.json"))?.birthtimeMs || logs[0]?.t || 0;
  let waitMin = 0;
  const steps = logs.map(({ key, t }) => {
    let min = Math.max(0, (t - prev) / 60000);
    prev = t;
    // the longest a step can honestly take; beyond that the run was waiting or stopped
    const limit = key === "motion" ? 40 + 22 * Math.max(moving, shots, 1) : key === "build3d" ? 25 + 5 * Math.max(shots, 1) : 60;
    if (min > limit) { waitMin += min; min = 0; }
    return { key, name: STEP_NAMES[key] || key, min: +min.toFixed(1) };
  });
  const fixes = { P0: 0, P1: 0, P2: 0 };
  for (const f of review?.fixes || []) if (fixes[f.rank] != null) fixes[f.rank] += 1;

  return {
    id, date: dateOf(id), title: script?.title || brief.title || id, look: brief.look || "painted", format: brief.format || "short", style: brief.style || "",
    channel: brief.channel || "default",
    finished: Boolean(final), targetSec: brief.targetSec || 30, durationSec: timeline?.durationSec ?? null,
    score: after ? Number(after[1]) : review?.score ?? null, firstScore: review?.score ?? null,
    hookScore: typeof script?.hookScore === "number" ? script.hookScore : Number(script?.hookScore) || null,
    words: (script?.lines || []).reduce((n, l) => n + String(l.text || "").split(/\s+/).filter(Boolean).length, 0),
    sources: new Set(research.match(/https?:\/\/[^\s)>\]]+/g) || []).size,
    shots, fixes, bytes: final?.size || 0,
    steps, makeMin: +steps.reduce((n, s) => n + s.min, 0).toFixed(1), waitMin: Math.round(waitMin), interrupted: waitMin > 0,
  };
}

export function analytics(root) {
  const videos = liveVideoDirs(path.join(root, "videos")).map((id) => videoNumbers(root, id)).filter(Boolean).reverse(); // newest first, deleted ones left out
  return { videos, stepNames: STEP_NAMES, hasIdeas: exists(path.join(root, "ideas")) };
}
