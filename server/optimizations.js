// Read-only view of REELIX/optimizations/<date>-<name>/ (the user, 6 Dec 2026): the record of each change to the main
// pipeline. meta.json says what it is and how far it got; 1-baseline.md, 2-plan.md, 3-test.md and 4-conclusion.md are
// shown as tabs. Tests themselves live in docs/experiments; meta.json "experiments" only links to them.
import path from "node:path";
import { dateOf, dirs, ls, readJson, readText, stat } from "./fsx.js";

/** Status order: what is being worked on first, then what is next, then ideas; finished work after. */
export const STATUSES = ["testing", "next", "idea", "done", "rejected"];
const OPEN = new Set(["testing", "next", "idea"]);

// The four files of an optimization, in order. A missing file is simply not shown.
const PARTS = [
  { id: "baseline", label: "Baseline", file: "1-baseline.md" },
  { id: "plan", label: "Plan", file: "2-plan.md" },
  { id: "test", label: "Tests", file: "3-test.md" },
  { id: "conclusion", label: "Conclusion", file: "4-conclusion.md" },
];

const expId = (link) => String(link || "").replace(/^docs\/experiments\//, "").replace(/\/+$/, "");

function summary(root, id) {
  const dir = path.join(root, "optimizations", id);
  const meta = readJson(path.join(dir, "meta.json")) || {};
  const status = STATUSES.includes(meta.status) ? meta.status : "idea";
  const expDir = path.join(root, "docs", "experiments");
  return {
    id, folder: dir,
    title: meta.title || id.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " "),
    status, open: OPEN.has(status),
    area: meta.area || "",
    created: meta.created || dateOf(id), finished: meta.finished || null,
    baselineVideo: meta.baselineVideo ? String(meta.baselineVideo).replace(/^videos\//, "") : null,
    experiments: (meta.experiments || []).map((link) => { const e = expId(link); return { id: e, found: Boolean(stat(path.join(expDir, e))?.isDirectory()) }; }),
    next: meta.next || "",
    summary: meta.summary || "",
    updated: stat(dir)?.mtime?.toISOString() ?? null,
  };
}

/** Every optimization, open ones first (by status order), each group newest first. */
export function listOptimizations(root) {
  const base = path.join(root, "optimizations");
  const items = dirs(base).filter((id) => /^\d{4}-\d{2}-\d{2}-/.test(id)).map((id) => summary(root, id));
  items.sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || String(b.created).localeCompare(String(a.created)));
  return { items, readme: readText(path.join(base, "README.md")), folder: base };
}

/** One optimization: its summary, the four parts (when written) and any other files in its folder. */
export function optimizationDetail(root, id) {
  if (!/^\d{4}-\d{2}-\d{2}-[\w.-]+$/.test(id)) return null;   // only <date>-<name> folders, never "." or ".."
  const dir = path.join(root, "optimizations", id);
  if (!stat(dir)?.isDirectory()) return null;
  const known = new Set(["meta.json", ...PARTS.map((p) => p.file)]);
  return {
    ...summary(root, id),
    parts: PARTS.map((p) => ({ ...p, text: readText(path.join(dir, p.file)) })).filter((p) => p.text),
    files: ls(dir).filter((f) => !known.has(f)),
  };
}
