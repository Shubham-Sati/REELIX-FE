// Pure helpers for channels (major improvement 2, 19 Dec 2026): labels, counts, and the empty channel a new one starts from.

export const LANGUAGES = [{ value: "en", label: "English" }, { value: "hi", label: "Hindi" }];

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** "12 Shorts · 3 videos · 4 ideas" (what a channel holds). */
export const channelCounts = (c) => {
  const n = c?.counts || {};
  return [plural(n.shorts || 0, "Short", "Shorts"), plural(n.videos || 0, "video", "videos"), plural(n.ideas || 0, "idea", "ideas")].join(" · ");
};

/** The items of one channel (videos, ideas, analytics rows carry `channel`; none = Default's). */
export const inChannel = (items, id) => items.filter((x) => (x.channel || "default") === id);
/** Clip sets of one channel: only those cut from its own videos (YouTube-link sets live on the Clips page). */
export const clipsInChannel = (items, id) => items.filter((c) => c.channelId != null && c.channelId === id);

/** Where things live (19 Dec 2026): a channel's page with its tab, and a video's own page under its channel. */
export const channelPath = (id, tab = "", extra = "") => `/channels/${encodeURIComponent(id || "default")}${tab ? `?tab=${tab}${extra}` : ""}`;
export const videoPath = (video, query = "") => `/channels/${encodeURIComponent(video?.channel || "default")}/videos/${encodeURIComponent(video?.id || "")}${query}`;

/** What the channel form starts from for a new channel. */
export const blankChannel = () => ({
  name: "", niche: "", nicheWords: "", language: "en", audience: "", tone: "", hookStyle: "", endingStyle: "",
  style: "explainer", look: "", voice: "", musicMood: "", market: "",
});

/** The looks a style offers (from the create options), planned ones left out: [{ value, label }]. */
export const looksOf = (options, style) => {
  const seen = new Set();
  return (options?.styles?.find((s) => s.id === style)?.dims || []).flatMap((d) => d.looks)
    .filter((l) => !l.planned && !seen.has(l.id) && seen.add(l.id)).map((l) => ({ value: l.id, label: l.label }));
};
