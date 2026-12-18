import { getJson, postJson } from "./client";

// Extra jobs on a finished video (server/extras.js): thumbnail choices, the Hindi version, clips.
export const fetchExtra = (options) => getJson("/api/extras", options);
export const postStartExtra = (body) => postJson("/api/extras", body);       // { kind: "thumbs" | "dub" | "clips", video, url, count, frame }
export const postStopExtra = () => postJson("/api/extras/stop");
export const postClearExtra = () => postJson("/api/extras/clear");
export const fetchClips = (options) => getJson("/api/clips", options);
// can this video be cut, and into how many clips: { video: id } or { url: a YouTube link }
export const fetchClipCheck = (query, options) => getJson(`/api/clips/check?${new URLSearchParams(query)}`, options);
export const postUseThumbnail = (id, use) => postJson(`/api/videos/${encodeURIComponent(id)}/thumbnail`, { use });
