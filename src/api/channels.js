import { getJson, postJson } from "./client";

/** Every channel, Default first: { id, name, logo (URL or null), niche, tone, formats, look, voice, ..., counts: { shorts, videos, ideas, total } }. */
export const fetchChannels = (options) => getJson("/api/channels", options);
/** Save a channel (no id = a new one). logo: undefined = keep it, null = remove it, "data:image/...;base64,..." = the new logo. */
export const postSaveChannel = (id, channel, logo) =>
  postJson(id ? `/api/channels/${encodeURIComponent(id)}` : "/api/channels", { channel, ...(logo !== undefined ? { logo } : {}) });
/** Delete a channel from the app (its channel.json is marked deleted; Default and a channel with videos cannot be deleted). */
export const postDeleteChannel = (id) => postJson(`/api/channels/${encodeURIComponent(id)}/delete`);
