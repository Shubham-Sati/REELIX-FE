// "Find ideas" from the app (roadmap #29, 9 Dec 2026): runs the same command as `reelix viral-ideas [n] [topic]`
// (node REELIX/cli/viral-ideas.mjs), detached, and reports how far it is. reelix writes the ideas into REELIX/ideas/ itself;
// this file only keeps its own note (FE-Reelix/.runs/ideas-find.json + one log per search).
//   - one search at a time. It uses no local model (YouTube search with yt-dlp + Claude), so it may run next to a video.
//   - with no terminal the CLI never asks "Make one of these now?": it saves the list and ends.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { readJson, readText, exists } from "./fsx.js";
import { HttpError, slug } from "./runs.js";
import { channelsModule } from "./channels.js";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUN_DIR = process.env.FE_REELIX_RUNS || path.join(HERE, ".runs");
const STATE = path.join(RUN_DIR, "ideas-find.json");
export const FIND_COUNTS = [3, 5, 10];
const ESC = String.fromCharCode(27);
const ANSI = new RegExp(`${ESC}\\[[0-9;]*[A-Za-z]`, "g");

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const ageSec = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));

/** What the search is doing: idle | running | finished | failed | stopped. */
export function findStatus(root) {
  const job = readJson(STATE);
  if (!job) return { state: "idle" };
  const out = path.join(root, job.base + ".json");
  const running = Boolean(job.pid) && alive(job.pid);
  const lines = (readText(job.logFile) || "").replace(ANSI, "").split("\n").map((l) => l.trim()).filter(Boolean);
  // the CLI prints "<stage> · <detail>  42%  ~2m 10s left" every 30 s when it has no terminal
  const prog = [...lines].reverse().map((l) => /^[│|]?\s*(.+?)\s+(\d+)%\s+~(.+?) left$/.exec(l)).find(Boolean);
  const base = { count: job.count, topic: job.topic, deep: Boolean(job.deep), channel: job.channel || "default", startedAt: job.startedAt, elapsedSec: ageSec(job.startedAt), file: path.basename(out) };
  if (running) return { ...base, state: "running", step: prog ? prog[1] : "Starting", pct: prog ? Number(prog[2]) : 0, left: prog ? prog[3] : "" };
  const list = readJson(out);
  const fresh = list && fs.statSync(out).mtimeMs >= new Date(job.startedAt).getTime() - 1000;   // written by THIS search
  if (job.stopped) return { ...base, state: "stopped", message: "Stopped. No new ideas were saved." };
  if (fresh && list.ideas?.length) return { ...base, state: "finished", names: list.ideas.map((d) => d.name).filter(Boolean), message: `${list.ideas.length} new idea${list.ideas.length > 1 ? "s" : ""} saved.` };
  const err = [...lines].reverse().find((l) => /error|limit|not found|exited|no ideas/i.test(l));
  return { ...base, state: "failed", message: err || lines[lines.length - 1] || "The search ended without ideas." };
}

/** Start a search: { count: 3|5|10, topic: "" (= the channel niche), channel: "<id>" (none or "default" = REELIX/config/voice.md) }.
 *  With notes ({ topic, notes }): ONE in-depth idea about exactly that topic, covering only what the notes ask for (20 Dec 2026). 
 *  No shell is involved. */
export async function startFind(root, input = {}) {
  if (findStatus(root).state === "running") throw new HttpError(409, "Ideas are already being found. Wait for this search to end.");
  const notes = [...String(input.notes || "")].map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? " " : ch)).join("").replace(/\s+/g, " ").trim();   // no control characters
  if (notes.length > 600) throw new HttpError(400, "Keep the notes under 600 characters.");
  const count = notes ? 1 : Number(input.count);
  if (!notes && !FIND_COUNTS.includes(count)) throw new HttpError(400, `Pick ${FIND_COUNTS.join(", ")} ideas.`);
  const topic = String(input.topic || "").replace(/\s+/g, " ").trim();
  if (topic.length > 80) throw new HttpError(400, "Keep the topic under 80 characters.");
  if (topic && !/^[\p{L}\p{N} ,.'&-]+$/u.test(topic)) throw new HttpError(400, "Use only letters, numbers, spaces and , . ' & - in the topic.");
  if (topic && slug(topic).length < 2) throw new HttpError(400, "Write a topic of at least 2 letters, or leave it empty.");
  if (notes && !topic) throw new HttpError(400, "Write the topic the notes are about, for example: lion vs wolf.");
  const cli = path.join(root, "cli", "viral-ideas.mjs");
  if (!exists(cli)) throw new HttpError(500, `reelix was not found at ${cli}.`);
  const chId = input.channel && input.channel !== "default" ? String(input.channel) : null;
  if (chId && !(await channelsModule(root)).getChannel(root, chId)) throw new HttpError(400, "That channel was not found. Pick another channel at the top.");

  fs.mkdirSync(RUN_DIR, { recursive: true });
  const startedAt = new Date().toISOString();
  const logFile = path.join(RUN_DIR, `${startedAt.replace(/[:.]/g, "-")}-ideas.log`);
  // the same file name the CLI makes: ideas/<UTC date>-<topic, or <channel>-niche, or channel-niche>-<n> (REELIX cli/viral-ideas.mjs)
  const base = path.join("ideas", `${startedAt.slice(0, 10)}-${slug(topic || (chId ? `${chId}-niche` : "channel-niche"))}-${count}`);
  const fd = fs.openSync(logFile, "a");
  const env = { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", PATH: [process.env.PATH, "/opt/homebrew/bin", "/usr/local/bin", path.join(os.homedir(), ".local", "bin")].filter(Boolean).join(path.delimiter) };
  const child = spawn(process.execPath, [cli, String(count), ...(topic ? ["--topic", topic] : []), ...(notes ? ["--notes", notes] : []), ...(chId ? ["--channel", chId] : [])], { cwd: root, detached: true, stdio: ["ignore", fd, fd], env });
  child.unref();
  fs.closeSync(fd);
  fs.writeFileSync(STATE, JSON.stringify({ pid: child.pid, count, topic, deep: Boolean(notes), channel: chId || "default", base, logFile, startedAt }, null, 1));
  return findStatus(root);
}

/** Stop the search (the CLI, its YouTube search and its Claude run). A list it has not written yet is not saved. */
export function stopFind(root) {
  const job = readJson(STATE);
  if (!job?.pid || !alive(job.pid)) throw new HttpError(409, "No search is running.");
  fs.writeFileSync(STATE, JSON.stringify({ ...job, stopped: true }, null, 1));
  const signal = (sig) => { try { process.kill(-job.pid, sig); } catch { try { process.kill(job.pid, sig); } catch { /* already gone */ } } };
  signal("SIGTERM");
  setTimeout(() => { if (alive(job.pid)) signal("SIGKILL"); }, 4000).unref();
  return { ...findStatus(root), state: "stopped" };
}

/** Forget the last search's result (only when none is running). The ideas and the log stay. */
export function clearFind() {
  const job = readJson(STATE);
  if (job?.pid && alive(job.pid)) throw new HttpError(409, "Ideas are still being found.");
  try { fs.unlinkSync(STATE); } catch { /* nothing to clear */ }
  return { state: "idle" };
}
