// Which pipeline steps to show for one video. Pure, no React.

/**
 * Only the steps this video follows, numbered 1, 2, 3 ... in order, with the phases they belong to.
 *  - a step its look never uses (status "skipped") is left out
 *  - on a FINISHED video, a step that left nothing in the folder ("missing": it did not exist yet when the video was made)
 *    is left out too. On an unfinished video it stays, because it is still to come.
 * steps: [{ key, n, phase, status, ... }] with phase = index into `phases`. Returns { steps, phases } with both renumbered.
 */
export function followedSteps(steps = [], phases = [], { finished = false } = {}) {
  const kept = steps.filter((s) => s.status !== "skipped" && !(finished && s.status === "missing"));
  const used = [...new Set(kept.map((s) => s.phase))].sort((a, b) => a - b);
  return {
    phases: used.map((p) => phases[p]),
    steps: kept.map((s, i) => ({ ...s, n: i + 1, phase: used.indexOf(s.phase) })),
  };
}
