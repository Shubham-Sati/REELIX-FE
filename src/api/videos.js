import { getJson } from "./client";

export const fetchVideos = (options) => getJson("/api/videos", options);
export const fetchVideo = (id, options) => getJson(`/api/videos/${encodeURIComponent(id)}`, options);
