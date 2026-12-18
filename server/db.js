// The REELIX database (REELIX/cli/db.mjs -> REELIX/library/reelix.db), as the local API uses it (15 Dec 2026).
// The API reads text files of videos, ideas, experiments and optimizations through it: the database copy is used when it is
// current (same size and change time as the file), else the file is read and the copy renewed, so the answer is always what
// is on disk. Channels and the published mark live only in the database (server/publish.js is the only writer here).
// No database (REELIX_DB=0, a test folder without cli/db.mjs, an old Node): everything reads the files, as before.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

let db = null;
/** Called once when the API starts. Loading is async; until it is done (a few ms) the API reads the files. */
export function initDb(root) {
  const file = path.join(root, "cli", "db.mjs");
  if (process.env.REELIX_DB === "0" || !fs.existsSync(file)) return Promise.resolve(null);
  return import(pathToFileURL(file).href).then((m) => { db = m.openDb(root); return db; }).catch(() => null);
}
export const theDb = () => db;
/** Run something on the database; any error (locked, missing table) gives the fallback instead. */
export const withDb = (fn, fallback = null) => { try { return db ? fn(db) : fallback; } catch { return fallback; } };
