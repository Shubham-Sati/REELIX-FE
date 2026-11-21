// Pure helpers that turn the raw video list into what the screens need: filtered lists and totals.

const SORTS = {
  newest: (a, b) => (b.updated || b.date || "").localeCompare(a.updated || a.date || ""),
  oldest: (a, b) => (a.updated || a.date || "").localeCompare(b.updated || b.date || ""),
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1),
  title: (a, b) => a.title.localeCompare(b.title),
};

export function filterVideos(videos, { query = "", look = "all", style = "all", from = "", sort = "newest" } = {}) {
  const q = query.trim().toLowerCase();
  return videos
    .filter((v) => (look === "all" || v.look === look) && (style === "all" || v.style === style) && (!from || (v.date || "") >= from))
    .filter((v) => !q || [v.title, v.name, v.about, v.lookLabel, v.id, v.story?.hook].some((s) => (s || "").toLowerCase().includes(q)))
    .sort(SORTS[sort] || SORTS.newest);
}

export function filterExperiments(experiments, query = "") {
  const q = query.trim().toLowerCase();
  return q ? experiments.filter((e) => `${e.title} ${e.id}`.toLowerCase().includes(q)) : experiments;
}

export function filterIdeas(ideas, query = "") {
  const q = query.trim().toLowerCase();
  return q ? ideas.filter((d) => `${d.title} ${d.hook} ${d.about} ${d.topic} ${d.name}`.toLowerCase().includes(q)) : ideas;
}

export function libraryStats(videos) {
  const finished = videos.filter((v) => v.status === "finished");
  const scored = videos.filter((v) => v.score != null);
  const sum = (fn) => videos.reduce((n, v) => n + (fn(v) || 0), 0);
  return {
    videos: videos.length,
    finished: finished.length,
    averageScore: scored.length ? scored.reduce((n, v) => n + v.score, 0) / scored.length : null,
    seconds: sum((v) => v.durationSec),
    pictures: sum((v) => v.counts?.pictures),
    clips: sum((v) => v.counts?.clips),
    bytes: sum((v) => v.videoBytes),
  };
}

/** Videos for the landing page: the newest finished one of every look first, then the rest. */
export function showcase(videos, count = 5) {
  const finished = videos.filter((v) => v.video).sort(SORTS.newest);
  const seen = new Set();
  const firsts = finished.filter((v) => !seen.has(v.look) && seen.add(v.look));
  const rest = finished.filter((v) => !firsts.includes(v));
  return [...firsts, ...rest].slice(0, count);
}
