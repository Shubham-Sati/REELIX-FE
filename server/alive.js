// Is a job this app started still running? The saved process number alone is not proof: macOS gives the number of a finished
// program to a new one (23 Dec 2026: a finished Short showed as "running" because its number had gone to Siri, and Stop would
// have closed Siri). So the program behind the number must also be one of REELIX's own commands (node .../cli/<name>.mjs).
import { execFileSync } from "node:child_process";

export function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try { return /\/cli\/[a-z-]+\.mjs(\s|$)/.test(execFileSync("/bin/ps", ["-ww", "-o", "command=", "-p", String(pid)], { encoding: "utf8" })); }
  catch { return false; } // ps exits 1 when nothing has that number
}
