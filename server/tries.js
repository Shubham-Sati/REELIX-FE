// Picture tries (user, 6 Dec 2026): every shot picture and hero picture with all its tries, oldest first, and which one the
// video uses. Read from what REELIX already keeps (cli/pipeline.mjs "best of 3"):
//   shots:  assets/images/s<scene>_<shot>.png (used) + s<scene>_<shot>-try<N>.png, fault counts in assets/shot-tries.json
//   heroes: characters/<name>-hero.png (used) + <name>-hero-try<N>.png, fault counts in assets/hero-tries.json
// The used picture is matched to its try by its bytes, so a try put back by hand shows as used. "Use this" (pickTry) copies a try
// over the used picture (only while the shot is not made yet); the picture it replaces is kept as a new try first, so nothing is ever lost. Picks are logged in
// assets/picked.json. This is the third thing FE-Reelix may write into REELIX (after starting runs and character photos).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readJson, exists, ls, mediaUrl } from "./fsx.js";

const SHOT = /^(s\d+_\d+)(?:-try(\d+))?\.png$/;
const HERO = /^(.+)-hero(?:-try(\d+))?\.png$/;
const hash = (f) => { try { return crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex"); } catch { return null; } };
const ver = (f) => { try { const s = fs.statSync(f); return `${Math.round(s.mtimeMs)}-${s.size}`; } catch { return "0"; } };

class TryError extends Error { constructor(status, message) { super(message); this.status = status; } }
export { TryError };

function kindOf(kind) {
  return kind === "hero"
    ? { rel: "characters", re: HERO, tries: "hero-tries.json", file: (n, t) => `${n}-hero${t ? `-try${t}` : ""}.png` }
    : { rel: "assets/images", re: SHOT, tries: "shot-tries.json", file: (n, t) => `${n}${t ? `-try${t}` : ""}.png` };
}

/** Faults per try from REELIX's tries file. Shots: { name: [{try, faults, kept}] }; heroes: keyed by the character's name. */
function faultsOf(dir, k) {
  const raw = readJson(path.join(dir, "assets", k.tries), {}) || {}, out = {};
  for (const [key, list] of Object.entries(raw)) {
    const slugKey = k.tries === "hero-tries.json" ? key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : key;
    out[slugKey] = Object.fromEntries((Array.isArray(list) ? list : []).map((t) => [t.try, t.faults]));
  }
  return out;
}

/** Every picture of one kind with its tries: [{ name, used, picked, items: [{ try, url, faults, used }] }], oldest try first. */
export function pictureTries(root, id, kind = "shot") {
  const dir = path.join(root, "videos", id), k = kindOf(kind), folder = path.join(dir, k.rel);
  const files = ls(folder, k.re), groups = new Map();
  for (const f of files) { const m = k.re.exec(f); if (!m) continue; const g = groups.get(m[1]) || { tries: [], final: null }; if (m[2]) g.tries.push(+m[2]); else g.final = f; groups.set(m[1], g); }
  const faults = faultsOf(dir, k), picked = readJson(path.join(dir, "assets", "picked.json"), {}) || {};
  const u = (f) => `${mediaUrl("videos", id, `${k.rel}/${f}`)}?v=${ver(path.join(folder, f))}`;
  // "Use this" only while the picture can still change the video (user, 6 Dec 2026): never once final.mp4 exists; a shot only
  // until its clip is made; a hero only until the shot pictures are drawn from it.
  const rendered = exists(path.join(dir, "final.mp4"));
  const shotsDrawn = ls(path.join(dir, "assets", "images"), /^s\d+_\d+\.png$/).length > 0;
  const canPick = (name) => !rendered && (kind === "hero" ? !shotsDrawn : !exists(path.join(dir, "assets", "clips", `${name}.mp4`)) && !exists(path.join(dir, "assets", "clips", "raw", `${name}.mp4`)));   // Wan writes clips/raw/ first
  const out = [];
  for (const [name, g] of groups) {
    if (!g.final) continue;
    const tries = g.tries.sort((a, b) => a - b), fh = tries.length ? hash(path.join(folder, g.final)) : null;
    const same = tries.find((t) => hash(path.join(folder, k.file(name, t))) === fh);
    const items = tries.map((t) => ({ try: t, url: u(k.file(name, t)), faults: faults[name]?.[t] ?? null, used: t === same }));
    if (!same) items.push({ try: (tries.at(-1) || 0) + 1, url: u(g.final), faults: faults[name]?.[(tries.at(-1) || 0) + 1] ?? null, used: true, latest: true });
    const usedTry = items.find((i) => i.used)?.try;
    const byYou = picked[`${kind}:${name}`]?.try === usedTry;
    out.push({ name, kind, items, usedTry, canPick: canPick(name), picked: items.length < 2 ? "first try" : byYou ? "picked by you" : `best of ${items.length}` });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

/** "Use this": make try N the picture the video uses. body: { kind: "shot" | "hero", name, try }. */
export function pickTry(root, id, body) {
  const dir = path.join(root, "videos", id), kind = body?.kind === "hero" ? "hero" : "shot", k = kindOf(kind), folder = path.join(dir, k.rel);
  const name = String(body?.name || ""), t = Number(body?.try);
  if (!k.re.test(k.file(name)) || name.includes("/") || !Number.isInteger(t) || t < 1) throw new TryError(400, "Unknown picture.");
  const group = pictureTries(root, id, kind).find((g) => g.name === name);
  const item = group?.items.find((i) => i.try === t);
  if (!group || !item) throw new TryError(404, "That try was not found.");
  if (item.used) return { ok: true, unchanged: true };
  if (!group.canPick) throw new TryError(409, kind === "hero" ? "The shot pictures are already drawn from this hero, so it can no longer be changed here." : "This shot is already made (its clip or the final video exists), so its picture can no longer be changed here.");
  const final = path.join(folder, k.file(name));
  // the used picture has no try file of its own (it was the newest): keep it as the next try before replacing it
  const latest = group.items.find((i) => i.latest);
  if (latest) fs.copyFileSync(final, path.join(folder, k.file(name, latest.try)));
  fs.copyFileSync(path.join(folder, k.file(name, t)), final);
  if (kind === "shot") fs.rmSync(path.join(folder, `${name}_fg.png`), { force: true });   // its 2.5D layer belongs to the old picture
  const pf = path.join(dir, "assets", "picked.json"), picked = readJson(pf, {}) || {};
  picked[`${kind}:${name}`] = { try: t, at: new Date().toISOString(), from: "FE-Reelix" };
  fs.mkdirSync(path.dirname(pf), { recursive: true }); fs.writeFileSync(pf, JSON.stringify(picked, null, 1));
  const clip = kind === "shot" && exists(path.join(dir, "assets", "clips", `${name}.mp4`));
  return { ok: true, clipMadeFromOld: clip, rendered: exists(path.join(dir, "final.mp4")) };
}
