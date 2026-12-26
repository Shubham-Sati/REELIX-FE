// The script approval stop of Puppet 2D videos (22 Dec 2026, the user: "once the script is made I will read that and mark that as
// approved then we can start rest of the work"). The run writes script-request.json and waits, with no timer, for script-answer.json.
// This file shows the request and writes that one answer file, only for the video being made now and only while it asks.
import fs from "node:fs";
import path from "node:path";
import { exists, mediaUrl, readJson, readText } from "./fsx.js";

export class ScriptError extends Error { constructor(status, message) { super(message); this.status = status; } }

const openRequest = (dir) => {
  const req = readJson(path.join(dir, "script-request.json")), ans = readJson(path.join(dir, "script-answer.json"));
  return req?.hash && !exists(path.join(dir, "script-approved.json")) && ans?.hash !== req.hash ? req : null;
};
/** One "## Title" part of research.md, without its title. */
const part = (md, title) => { const m = new RegExp(`^##+\\s*${title}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|$(?![\\s\\S]))`, "im").exec(md || ""); return m ? m[1].trim() : ""; };

/** For the run status: the script to read, or null when nothing is asked. */
export function scriptRequest(root, id) {
  if (!id) return null;
  const dir = path.join(root, "videos", id), req = openRequest(dir), S = req && readJson(path.join(dir, "script.json"));
  if (!Array.isArray(S?.lines)) return null;
  const md = readText(path.join(dir, "research.md")), words = S.lines.reduce((n, l) => n + String(l.text || "").split(/\s+/).filter(Boolean).length, 0);
  return { hash: req.hash, round: req.round || 1, warnings: req.warnings || [], title: S.title || "", titleEn: S.titleEn || "", book: S.book || "", words, seconds: Math.round(words / 2.5),
    check: part(md, "Please check"), changes: part(md, "Changes"),
    lines: S.lines.map((l, i) => ({ n: i + 1, scene: l.scene ?? "", speaker: l.speaker || "Narrator", emotion: l.emotion || "", pace: l.pace || "", text: l.text || "", source: l.source || "" })) };
}

/** Approve or ask for changes. body: { answer: "approve" | "changes", notes, hash } (hash = the script that was on the screen). */
export function answerScript(root, run, body) {
  if (run.state !== "running" || !run.id) throw new ScriptError(409, "No video is waiting for your approval.");
  const dir = path.join(root, "videos", run.id), req = openRequest(dir);
  if (!req) throw new ScriptError(409, "This video is not waiting for your approval any more.");
  if (body?.hash !== req.hash) throw new ScriptError(409, "The script has changed since you opened it. Read the new one first.");
  const answer = body.answer === "approve" ? "approve" : body.answer === "changes" ? "changes" : null, notes = String(body.notes || "").trim().slice(0, 4000);
  if (!answer) throw new ScriptError(400, "Approve the script or ask for changes.");
  if (answer === "changes" && notes.length < 3) throw new ScriptError(400, "Write what should change.");
  const file = path.join(dir, "script-answer.json");
  fs.writeFileSync(`${file}.tmp`, JSON.stringify({ answer, ...(answer === "changes" ? { notes } : {}), hash: req.hash, at: new Date().toISOString(), from: "FE-Reelix" }, null, 1));
  fs.renameSync(`${file}.tmp`, file);
  return { answer };
}

// ---------- the second stop: new characters (23 Dec 2026) ----------
// The run draws the people who are not in library/puppets yet, writes characters-request.json and waits, with no timer, for
// characters-answer.json. Changes are made by Claude in the chat; the run then asks again with the new pictures (another hash).
const openCharacters = (dir) => {
  const req = readJson(path.join(dir, "characters-request.json")), ans = readJson(path.join(dir, "characters-answer.json"));
  return req?.hash && Array.isArray(req.people) && !exists(path.join(dir, "characters-approved.json")) && ans?.hash !== req.hash ? req : null;
};

/** For the run status: the characters of this story, or null when nothing is asked. isNew = waits for the user; the others were
 *  approved before (as they are, or the same person in other clothes: `known`) and are only shown. */
export function characterRequest(root, id) {
  const dir = path.join(root, "videos", id || "-"), req = id ? openCharacters(dir) : null, cards = req && readJson(path.join(dir, "characters", "cards.json"));
  const now = cards?.hash === req?.hash ? cards : req, stamp = (f) => { try { return Math.round(fs.statSync(path.join(dir, f)).mtimeMs); } catch { return 0; } };
  return req && { hash: req.hash, round: req.round || 1, people: [...now.people, ...(now.approved || []).map((p) => ({ ...p, known: p.id }))].map((p) => ({ id: p.id, isNew: !p.known, name: p.name || p.id, hindi: p.hindi || "", wears: p.wears || "", source: p.source || "", url: `${mediaUrl("videos", id, p.card)}?v=${req.hash}-${stamp(p.card)}` })) };
}

/** Approve the characters. body: { hash } (hash = the pictures that were on the screen). */
export function approveCharacters(root, run, body) {
  if (run.state !== "running" || !run.id) throw new ScriptError(409, "No video is waiting for your approval.");
  const dir = path.join(root, "videos", run.id), req = openCharacters(dir);
  if (!req) throw new ScriptError(409, "This video is not waiting for your approval any more.");
  if (body?.hash !== req.hash) throw new ScriptError(409, "A character has changed since you opened this. Look at the new picture first.");
  const file = path.join(dir, "characters-answer.json");
  fs.writeFileSync(`${file}.tmp`, JSON.stringify({ answer: "approve", hash: req.hash, at: new Date().toISOString(), from: "FE-Reelix" }, null, 1));
  fs.renameSync(`${file}.tmp`, file);
  return { answer: "approve" };
}
