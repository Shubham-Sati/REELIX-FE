// Pure maths for the Analytics page: turns the per-video numbers from /api/analytics into chart data.
// Every chart is { labels, series: [{ name, values }], links }. links says which videos each label is about, so the charts
// can light the same video up together (ChartGroup).
import { lookName } from "@/data/looks";

const avg = (list) => (list.length ? list.reduce((n, x) => n + x, 0) / list.length : null);
const round1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
const by = (list, key) => list.reduce((map, item) => { (map[item[key]] ||= []).push(item); return map; }, {});
/** A run whose time can be trusted: finished and never stopped or left waiting. */
const clean = (v) => v.finished && !v.interrupted && v.makeMin > 0;
/** Runs whose times may be averaged together: for Shorts only the 30-second ones (the usual kind), for videos all of them. */
const typical = (format) => (v) => clean(v) && (format === "video" ? v.format === "video" : v.format !== "video" && v.targetSec <= 30);

/** "short" or "video": Shorts and long videos are never mixed in one set of numbers. */
export const formatOf = (v) => (v.format === "video" ? "video" : "short");

export function headline(videos) {
  const done = videos.filter((v) => v.finished);
  const both = done.filter((v) => v.score != null && v.firstScore != null);
  const fixes = done.reduce((n, v) => ({ P0: n.P0 + v.fixes.P0, P1: n.P1 + v.fixes.P1, P2: n.P2 + v.fixes.P2 }), { P0: 0, P1: 0, P2: 0 });
  return {
    finished: done.length, total: videos.length,
    averageScore: round1(avg(done.filter((v) => v.score != null).map((v) => v.score))),
    gain: round1(avg(both.map((v) => v.score - v.firstScore))), compared: both.length,
    seconds: done.reduce((n, v) => n + (v.durationSec || 0), 0),
    makeMin: videos.reduce((n, v) => n + v.makeMin, 0),
    problems: fixes.P0 + fixes.P1 + fixes.P2, fixes,
    words: done.reduce((n, v) => n + v.words, 0),
  };
}

/** Oldest first, and the same order in every chart, so a video sits in the same place everywhere. */
const inOrder = (videos) => [...videos].sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.id.localeCompare(b.id));

/** One label per video. columns: [[series name, (video) => number]]. */
const perVideo = (videos, columns) => {
  const list = inOrder(videos);
  return { labels: list.map((v) => v.title), series: columns.map(([name, pick]) => ({ name, values: list.map(pick) })), links: list.map((v) => [v.id]) };
};

/** One label per look. value(list of that look's videos) -> number. */
const perLook = (videos, name, value) => {
  const rows = Object.entries(by(videos, "look")).map(([look, list]) => ({ label: lookName(look), value: value(list), ids: list.map((v) => v.id) })).sort((a, b) => b.value - a.value);
  return { labels: rows.map((r) => r.label), series: [{ name, values: rows.map((r) => r.value) }], links: rows.map((r) => r.ids) };
};

export const scoreChart = (videos) => perVideo(videos.filter((v) => v.score != null), [["First review", (v) => v.firstScore ?? null], ["After fixes", (v) => v.score]]);

/** Work minutes; stopped and waiting time is not in makeMin. */
export const makeTimeChart = (videos) => perVideo(videos.filter((v) => v.finished && v.makeMin > 0), [["Minutes of work", (v) => Math.round(v.makeMin)]]);

export const problemChart = (videos) => perVideo(videos.filter((v) => v.finished), [["P0 must fix", (v) => v.fixes.P0], ["P1 should fix", (v) => v.fixes.P1], ["P2 polish", (v) => v.fixes.P2]]);

export const hookChart = (videos) => perVideo(videos.filter((v) => v.hookScore), [["Hook score", (v) => v.hookScore]]);

export const wordsChart = (videos) => perVideo(videos.filter((v) => v.words), [["Spoken words", (v) => v.words]]);

export const sizeChart = (videos) => perVideo(videos.filter((v) => v.bytes), [["File size", (v) => v.bytes]]);

export const lookCountChart = (videos) => perLook(videos, "Videos", (list) => list.length);

export const lookScoreChart = (videos) => perLook(videos.filter((v) => v.score != null), "Average score", (list) => round1(avg(list.map((v) => v.score))));

/** Typical minutes to make one, per look, from clean runs only (see typical). */
export const lookTimeChart = (videos, format) => perLook(videos.filter(typical(format)), "Average minutes", (list) => Math.round(avg(list.map((v) => v.makeMin))));

/** Looks that have at least one clean run, for the "where the time goes" picker. */
export const looksWithTimes = (videos, format) => [...new Set(videos.filter(typical(format)).map((v) => v.look))];

/** Average minutes per step for one look (clean runs only), in pipeline order. Not linked: a step is not a video. */
export function stepTimeChart(videos, look, stepNames, format) {
  const runs = videos.filter((v) => typical(format)(v) && v.look === look);
  const rows = Object.keys(stepNames).map((key) => {
    const times = runs.map((v) => v.steps.find((s) => s.key === key)?.min).filter((m) => m != null);
    return times.length ? { label: stepNames[key], value: round1(avg(times)) } : null;
  }).filter((r) => r && r.value > 0);
  return { labels: rows.map((r) => r.label), series: [{ name: "Average minutes", values: rows.map((r) => r.value) }], runs: runs.length };
}

/** Videos started on each day, oldest first. */
export function perDayChart(videos) {
  const days = Object.entries(by(videos.filter((v) => v.date), "date")).sort(([a], [b]) => a.localeCompare(b));
  const name = (date) => `${Number(date.slice(8))} ${new Date(`${date}T00:00:00`).toLocaleString("en-GB", { month: "short" })}`;
  return { labels: days.map(([date]) => name(date)), series: [{ name: "Videos", values: days.map(([, list]) => list.length) }], links: days.map(([, list]) => list.map((v) => v.id)) };
}

export function ideaChart(ideas) {
  const n = (status) => ideas.filter((d) => d.status === status).length;
  const rows = ideas.length ? [["Not made yet", n("new")], ["Started", n("started")], ["Made", n("made")]] : [];
  return { labels: rows.map((r) => r[0]), series: [{ name: "Ideas", values: rows.map((r) => r[1]) }] };
}
