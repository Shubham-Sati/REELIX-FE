// Small read-only file helpers shared by the local API.
import fs from "node:fs";
import path from "node:path";
import { theDb } from "./db.js";

export const MIME = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime", ".wav": "audio/wav", ".mp3": "audio/mpeg",
  ".json": "application/json", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".srt": "application/x-subrip; charset=utf-8", ".vtt": "text/vtt; charset=utf-8",
};
export const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
export const VIDEO = /\.(mp4|webm|mov)$/i;
export const AUDIO = /\.(wav|mp3)$/i;

export const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
export const exists = (file) => fs.existsSync(file);
export const stat = (file) => { try { return fs.statSync(file); } catch { return null; } };
/** Text of a file. Files the REELIX database keeps (videos, ideas, experiments, optimizations; server/db.js) come from it when
 *  its copy is current; every other file, and everything when there is no database, is read from disk. */
export const readText = (file) => {
  const db = theDb();
  if (db) { let kept; try { kept = db.readText(file); } catch { /* read the file instead */ } if (kept !== undefined) return kept; }
  try { return fs.readFileSync(file, "utf8"); } catch { return null; }
};
export const readJson = (file, fallback = null) => { const text = readText(file); if (text == null) return fallback; try { return JSON.parse(text); } catch { return fallback; } };
/** Only the spoken lines of an .srt (user, 7 Dec 2026): drops cue numbers, time lines and blank lines, one line per subtitle line.
 *  For showing and copying; the .srt file itself (Download) keeps its numbers and times for YouTube Studio. */
export const srtText = (srt) => {
  const lines = (srt || "").replace(/\r/g, "").split("\n").map((l) => l.trim());
  // a number line is a cue number only when a time line follows it, so a subtitle that is just "1972" stays
  return lines.filter((l, i) => l && !/-->/.test(l) && !(/^\d+$/.test(l) && /-->/.test(lines[i + 1] || ""))).join("\n");
};
/** Last `max` characters of a text file (logs can be long). */
export const tail = (file, max = 6000) => {
  const text = readText(file);
  if (!text) return null;
  return text.length > max ? `... (first ${text.length - max} characters hidden)\n${text.slice(-max)}` : text;
};
export const ls = (dir, re) => { try { return fs.readdirSync(dir).filter((f) => !f.startsWith(".") && (!re || re.test(f))).sort(natural); } catch { return []; } };
export const dirs = (dir) => { try { return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name).sort(natural); } catch { return []; } };
export const mediaUrl = (kind, id, rel) => `/media/${kind}/${encodeURIComponent(id)}/${rel.split("/").map(encodeURIComponent).join("/")}`;
/** A video deleted from the app: its folder stays in REELIX/videos with a deleted.json mark, and the app no longer shows it. */
export const DELETED_MARK = "deleted.json";
export const isDeleted = (videoDir) => fs.existsSync(path.join(videoDir, DELETED_MARK));
/** Video folders the app shows: every folder in videos/ without the deleted mark. */
export const liveVideoDirs = (videosDir) => dirs(videosDir).filter((id) => !isDeleted(path.join(videosDir, id)));
export const dateOf = (id) => (/^\d{4}-\d{2}-\d{2}/.exec(id) || [null])[0];
/** Resolve <base>/<rel> and refuse anything that escapes <base>. */
export const safeJoin = (base, rel) => {
  const full = path.resolve(base, rel);
  return full === base || full.startsWith(base + path.sep) ? full : null;
};
