import { getJson, postJson } from "./client";

export const fetchVideos = (options) => getJson("/api/videos", options);
export const fetchVideo = (id, options) => getJson(`/api/videos/${encodeURIComponent(id)}`, options);
// marks the video as deleted (deleted.json in its folder): the app hides it, the folder stays in REELIX/videos
export const postDeleteVideo = (id) => postJson(`/api/videos/${encodeURIComponent(id)}/delete`);
// the published mark (REELIX database): { published: true | false, platforms, link }
export const postPublish = (id, body) => postJson(`/api/videos/${encodeURIComponent(id)}/publish`, body);
// "Use this" on a picture try: that try becomes the picture the video uses (server/tries.js; the replaced one is kept as a try)
export const postPickTry = (id, body) => postJson(`/api/videos/${encodeURIComponent(id)}/pick`, body);
