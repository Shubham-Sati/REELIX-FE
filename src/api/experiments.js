import { getJson } from "./client";

export const fetchExperiments = (options) => getJson("/api/experiments", options);
export const fetchExperiment = (id, options) => getJson(`/api/experiments/${encodeURIComponent(id)}`, options);
