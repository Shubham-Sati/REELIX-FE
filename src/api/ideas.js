import { getJson, postJson } from "./client";

/** { ideas: [...], folder }: saved ideas from `reelix viral-ideas`. */
export const fetchIdeas = (options) => getJson("/api/ideas", options);

/** "Find ideas" (runs `reelix viral-ideas` on the server): { state: idle | running | finished | failed | stopped, pct, step, left, names, message }. */
export const fetchIdeaFind = (options) => getJson("/api/ideas/find", options);
export const postStartIdeaFind = (body) => postJson("/api/ideas/find", body);
export const postStopIdeaFind = () => postJson("/api/ideas/find/stop");
export const postClearIdeaFind = () => postJson("/api/ideas/find/clear");
/** Delete a saved idea from the app: the server adds its name to REELIX/ideas/deleted.json (the idea stays in its list file). */
export const postDeleteIdea = (name) => postJson(`/api/ideas/${encodeURIComponent(name)}/delete`);
