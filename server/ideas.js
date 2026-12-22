// Saved ideas from `reelix viral-ideas` (REELIX/ideas/*.json), read-only. Same rules as REELIX/cli/list-ideas.mjs
// (the same story saved twice counts once; an idea is "made" when a video with its name has final.mp4 and lessons.md, i.e. every step ran), plus one more:
// a video made under ANOTHER name about the same story also counts (for example the idea "ann-hodges-meteorite" and the
// videos "meteorite-ai" / "meteorite-lego"). That match is by shared words, so the card always names the video it found.
import path from "node:path";
import fs from "node:fs";
import { readJson, ls, exists, stat, liveVideoDirs } from "./fsx.js";

const DELETED = "deleted.json";   // REELIX/ideas/deleted.json: { deleted: { <idea name>: { at } } }; the lists themselves are never changed

const words = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 3));
const same = (a, b) => { const A = words(a), B = words(b); const n = [...A].filter((w) => B.has(w)).length; return n >= 3 && n / Math.min(A.size, B.size) >= 0.6; };

/** Same story? Compares the important words of an idea with those of a video (title, hook, description). */
function sameStory(ideaWords, videoWords) {
  const shared = [...ideaWords].filter((w) => videoWords.has(w)).length;
  return shared >= 6 && shared / Math.max(1, Math.min(ideaWords.size, videoWords.size)) >= 0.3; // unrelated pairs share about 1 to 4 words
}

const TREND_FROM = { youtube: 1, "google-trending": 1, "people-ask": 1, wikipedia: 1, anniversary: 1, "channel-winners": 1, "web-search": 1 };

export function listIdeas(root) {
  const dir = path.join(root, "ideas");
  const videosDir = path.join(root, "videos");
  // every video: its name, whether it is finished, and the words of its story
  const videos = liveVideoDirs(videosDir).map((id) => {   // deleted videos (deleted.json) are left out
    const brief = readJson(path.join(videosDir, id, "brief.json"));
    if (!brief) return null;
    const script = readJson(path.join(videosDir, id, "script.json"));
    return { id, name: id.replace(/^\d{4}-\d{2}-\d{2}-/, ""), title: script?.title || brief.title || id, look: brief.look || "painted",
      finished: exists(path.join(videosDir, id, "final.mp4")) && exists(path.join(videosDir, id, "lessons.md")), words: words(`${script?.title || ""} ${script?.hook || ""} ${brief.about || ""}`) };
  }).filter(Boolean).reverse(); // newest first
  const files = ls(dir, /\.json$/i).filter((f) => !f.endsWith(".evidence.json"))
    .map((f) => ({ f, t: stat(path.join(dir, f))?.mtimeMs || 0 })).sort((a, b) => a.t - b.t); // oldest list first, like the CLI

  // every idea name: a video made from an idea (same name) belongs to that idea only, never to another idea "by story"
  // (16 Dec 2026: the microwave idea showed the fridge video's run, both share words like heat, food, kitchen)
  const ideaNames = new Set(files.flatMap(({ f }) => (readJson(path.join(dir, f))?.ideas || []).map((d) => d?.name).filter(Boolean)));
  // the fixed tag list (REELIX/config/idea-tags.json) and the ideas deleted in the app
  const tagList = (readJson(path.join(root, "config", "idea-tags.json"))?.tags || []).filter((t) => t?.id && t?.label).map((t) => ({ id: t.id, label: t.label }));
  const tagIds = new Set(tagList.map((t) => t.id));
  const gone = readJson(path.join(dir, DELETED))?.deleted || {};
  const seen = new Set();
  const all = [];
  for (const { f } of files) {
    const list = readJson(path.join(dir, f));
    if (!Array.isArray(list?.ideas)) continue;
    const topic = list.topic && !/^(none|ideas$)/i.test(list.topic) ? list.topic : "channel niche";
    for (const d of list.ideas) {
      if (!d?.name || seen.has(d.name) || all.some((x) => same(`${x.title} ${x.about}`, `${d.title} ${d.about}`))) continue;
      seen.add(d.name);
      if (gone[d.name]) continue;   // deleted in the app: hidden, still in its list on disk
      const ideaWords = words(`${d.title} ${d.about}`);
      const mine = videos.filter((v) => v.name === d.name).map((v) => ({ ...v, how: "name" }));
      const alike = videos.filter((v) => v.name !== d.name && !ideaNames.has(v.name) && sameStory(ideaWords, v.words)).map((v) => ({ ...v, how: "story" }));
      const found = [...mine, ...alike].sort((a, b) => Number(b.finished) - Number(a.finished)); // finished videos first
      all.push({
        name: d.name, title: d.title || d.name, hook: d.hook || "", about: d.about || "", why: d.why || "", score: Number(d.score) || 0,
        format: d.format === "video" ? "video" : "short", style: d.style || "animated", topic, saved: list.made || f.slice(0, 10), file: f,
        channel: list.channel || "default",   // the channel the list was found for (reelix viral-ideas --channel; none = Default)
        tags: (Array.isArray(d.tags) ? d.tags : []).filter((t) => tagIds.has(t)),   // what the idea is about (ids from config/idea-tags.json)
        source: list.source === "user" ? "user" : "scout", // "user": a list the user gave (list-level "source": "user"), shown in the Your ideas tab
        // where the idea-scout found it (REELIX #7 topic finder, 20 Dec 2026): youtube, google-trending, people-ask, wikipedia, anniversary,
        // channel-winners or web-search; signal = the exact query/page/event; timely = it rides a trend or a date (older lists: none)
        // a deep idea (the user's topic + notes, 20 Dec 2026): the notes, the checked facts with sources, and beats for a Short and a video
        notes: String(list.notes || "").slice(0, 600),
        research: (Array.isArray(d.research) ? d.research : []).slice(0, 25).map((r) => ({ point: String(r.point || ""), fact: String(r.fact || ""), url: /^https?:\/\//.test(r.source || "") ? r.source : "" })).filter((r) => r.fact),
        outline: { short: (d.outline?.short || []).map(String).slice(0, 10), video: (d.outline?.video || []).map(String).slice(0, 14) },
        trendFrom: TREND_FROM[d.source] ? d.source : "", signal: String(d.signal || "").slice(0, 200), timely: typeof d.timely === "boolean" ? d.timely : null,
        evidence: (d.evidence || []).slice(0, 3).map((e) => ({ title: e.title || "", url: /^https?:\/\//.test(e.url || "") ? e.url : "", views: e.views || 0, viewsPerDay: e.viewsPerDay || 0 })),
        status: found.some((v) => v.finished) ? "made" : found.length ? "started" : "new",
        videoId: found[0]?.id || null,
        videos: found.map((v) => ({ id: v.id, title: v.title, look: v.look, finished: v.finished, how: v.how })), // how: same "name", or same "story"
      });
    }
  }
  const order = { new: 0, started: 1, made: 2 };
  return { ideas: all.sort((a, b) => order[a.status] - order[b.status] || b.score - a.score), folder: dir, tags: tagList };
}

/** Delete an idea from the app: adds its name to REELIX/ideas/deleted.json. Nothing is removed: the idea stays in its list file,
 *  only the app (and `reelix list-ideas`) stops showing it. To show it again, take its name out of deleted.json. */
export function deleteIdea(root, name) {
  if (typeof name !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 80) { const e = new Error("That idea name is not valid."); e.status = 400; throw e; }
  if (!listIdeas(root).ideas.some((d) => d.name === name)) { const e = new Error("That idea was not found."); e.status = 404; throw e; }
  const file = path.join(root, "ideas", DELETED);
  const data = readJson(file) || {};
  data.about = "Ideas deleted in FE-Reelix: the app and `reelix list-ideas` no longer show them. Nothing was removed from the idea lists. Take a name out of \"deleted\" to show it again.";
  data.deleted = { ...(data.deleted || {}), [name]: { at: new Date().toISOString() } };
  fs.writeFileSync(file, JSON.stringify(data, null, 1));
  return { ok: true, name };
}
