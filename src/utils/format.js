// Every number, date and size on screen goes through here so they all look the same.

export function formatDuration(sec) {
  if (sec == null || Number.isNaN(Number(sec))) return "-";
  const total = Math.round(Number(sec));
  if (total >= 3600) return `${Math.floor(total / 3600)}h ${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}m`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

export function formatClock(sec) {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatBytes(bytes) {
  if (!bytes) return "-";
  const mb = bytes / 1048576;
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** "2026-11-19" -> "19 Nov 2026" */
export function formatDate(isoDay) {
  if (!isoDay) return "-";
  const d = new Date(`${String(isoDay).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(isoDay) : dateFormat.format(d);
}

export function formatScore(score) {
  return score == null ? "-" : `${Number(score).toFixed(Number.isInteger(Number(score)) ? 0 : 1)}/10`;
}

/** success / warning / destructive for a 0-10 review score. */
export function scoreTone(score) {
  if (score == null) return "neutral";
  if (score >= 7) return "success";
  if (score >= 5) return "warning";
  return "danger";
}

export function scoreWord(score) {
  if (score == null) return "not reviewed";
  if (score >= 7) return "good";
  if (score >= 5) return "needs work";
  return "weak";
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const toIsoDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** 419000 -> "419K", 1250000 -> "1.3M" */
export function formatCount(n) {
  if (!n) return "0";
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n);
}

/** Minutes of work as text: 22.4 -> "22 min", 224.6 -> "3h 45m". */
export function formatMinutes(min) {
  if (min == null) return "-";
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m} min`;
}
