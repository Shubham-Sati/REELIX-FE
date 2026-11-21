import { getJson } from "./client";

/** { videos: [numbers per video], stepNames } for the Analytics page. */
export const fetchAnalytics = (options) => getJson("/api/analytics", options);
