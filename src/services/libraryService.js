// Pure helpers that turn the raw video list into what the screens need: filtered lists and totals.

const SORTS = {
  newest: (a, b) => (b.updated || b.date || "").localeCompare(a.updated || a.date || ""),
  oldest: (a, b) => (a.updated || a.date || "").localeCompare(b.updated || b.date || ""),
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1),
  title: (a, b) => a.title.localeCompare(b.title),
};

export function filterVideos(videos, { query = "", look = "all", style = "all", from = "", sort = "newest", published = "all" } = {}) {
  const q = query.trim().toLowerCase();
  return videos
    .filter((v) => (look === "all" || v.look === look) && (style === "all" || v.style === style) && (!from || (v.date || "") >= from)
      && (published === "all" || Boolean(v.publish?.published) === (published === "yes")))
    .filter((v) => !q || [v.title, v.name, v.about, v.lookLabel, v.id, v.story?.hook].some((s) => (s || "").toLowerCase().includes(q)))
    .sort(SORTS[sort] || SORTS.newest);
}

/** The video type an experiment is about, from its folder name and title (experiments carry no type field). First match wins. */
export const EXPERIMENT_TYPES = [
  { id: "any", label: "All looks (pipeline)", test: /audio|sound|caption|tags|script|phase|lean|parallel|speed-control|kits-common/ },   // pipeline-wide tests first (they can name a look too)
  { id: "aimotion", label: "AI motion", test: /aimotion|ai motion|\bwan\b|wan-|klein/ },
  { id: "2d", label: "2D & Chalkboard", test: /chalk|\b2d\b|2d-|icons|maps/ },
  { id: "painted", label: "Painted", test: /painting|painted/ },
  { id: "lego", label: "Lego / 3D", test: /lego|kit-|toy|arm|soft-look|img2threejs|balloon/ },
];
export const experimentType = (e) => {
  const text = `${e.id} ${e.title}`.toLowerCase();
  return (EXPERIMENT_TYPES.find((t) => t.test.test(text)) || EXPERIMENT_TYPES.find((t) => t.id === "any")).id;
};

/** Experiments page: search, video type, channel ("all", "common" = for every channel, or a channel id) and a date range (from / to, "yyyy-mm-dd", both ends included). */
export function filterExperiments(experiments, { query = "", expType = "all", expChannel = "all", expFrom = "", expTo = "" } = {}) {
  const q = query.trim().toLowerCase();
  return experiments.filter((e) => (!q || `${e.title} ${e.id}`.toLowerCase().includes(q))
    && (expType === "all" || experimentType(e) === expType)
    && (expChannel === "all" || (expChannel === "common" ? !e.channel : e.channel === expChannel))
    && (!expFrom || (e.date || "") >= expFrom) && (!expTo || (e.date || "") <= expTo));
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
    published: videos.filter((v) => v.publish?.published).length,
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
