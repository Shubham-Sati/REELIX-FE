// Pure rules of the look tree (styles -> 2D / 3D / Diagrams -> looks). `styles` comes from /api/create-options.

export const EMPTY_PATH = { style: null, dim: null, look: null };

const usable = (dim) => dim.looks.some((l) => !l.planned);

/** A valid path, filled downward while there is only one thing to pick (for example Explainer has only 3D today). */
export function completePath(styles, { style, dim, look }) {
  const s = styles.find((x) => x.id === style);
  if (!s) return EMPTY_PATH;
  let d = s.dims.find((x) => x.id === dim && usable(x)) || null;
  if (!d && s.dims.filter(usable).length === 1) d = s.dims.find(usable);
  let l = d?.looks.find((x) => x.id === look && !x.planned) || null;
  if (d && !l && d.looks.filter((x) => !x.planned).length === 1) l = d.looks.find((x) => !x.planned);
  return { style: s.id, dim: d?.id || null, look: l?.id || null };
}

/** Every full path that can be made today, left to right: [{ style, dim, look }]. */
export function allPaths(styles) {
  return styles.flatMap((s) => s.dims.flatMap((d) => d.looks.filter((l) => !l.planned).map((l) => ({ style: s.id, dim: d.id, look: l.id }))));
}

/** The objects behind a path: { style, dim, look } (each may be undefined). */
export function resolvePath(styles, path) {
  const style = styles.find((x) => x.id === path.style);
  const dim = style?.dims.find((x) => x.id === path.dim);
  const look = dim?.looks.find((x) => x.id === path.look);
  return { style, dim, look };
}
