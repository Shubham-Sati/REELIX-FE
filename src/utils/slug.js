/** Folder name of a title. The same rule as REELIX (cli/common.mjs) and server/runs.js: keep the three in step. */
export default function slug(text) {
  return String(text).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** The first folder name that is not used yet: "name", then "name-2", "name-3" ... (`taken` = { name: anything }). */
export function freeName(name, taken = {}) {
  if (!taken[name]) return name;
  let n = 2;
  while (taken[`${name}-${n}`]) n += 1;
  return `${name}-${n}`;
}
