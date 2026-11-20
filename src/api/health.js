import { getJson } from "./client";

/** { ok, root }: is the REELIX folder found, and where. */
export const fetchHealth = (options) => getJson("/api/health", options);
