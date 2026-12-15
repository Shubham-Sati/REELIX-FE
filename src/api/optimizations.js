import { getJson } from "./client";

export const fetchOptimizations = (options) => getJson("/api/optimizations", options);
export const fetchOptimization = (id, options) => getJson(`/api/optimizations/${encodeURIComponent(id)}`, options);
