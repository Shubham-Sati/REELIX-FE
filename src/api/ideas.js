import { getJson } from "./client";

/** { ideas: [...], folder }: saved ideas from `reelix viral-ideas`. */
export const fetchIdeas = (options) => getJson("/api/ideas", options);
