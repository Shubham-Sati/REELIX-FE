import { getJson, postJson } from "./client";

// Making a video from the UI (server/runs.js).
export const fetchCreateOptions = (options) => getJson("/api/create-options", options);
export const fetchRun = (options) => getJson("/api/run", options);
export const postStartRun = (body) => postJson("/api/run", body); // { title, about, format, length, style, look, captions, music, clips } or { continueId }
export const postStopRun = () => postJson("/api/run/stop");
export const postClearRun = () => postJson("/api/run/clear");
// Character photos while a run waits for them (server/photos.js). Each returns the run status plus { result }.
export const postAddPhotos = (body) => postJson("/api/run/photos/add", body); // { slug, files: [{ name, data }] }
export const postOrderPhotos = (body) => postJson("/api/run/photos/order", body); // { slug, order: [file names] }
export const postAnswerPhotos = (body) => postJson("/api/run/photos/answer", body); // { answer: "continue" | "skip" }
// Puppet 2D: the run waits for the script to be approved (server/scriptApproval.js)
export const postApproveCharacters = (body) => postJson("/api/run/characters", body); // { hash }
export const postAnswerScript = (body) => postJson("/api/run/script", body); // { answer: "approve" | "changes", notes, hash }
