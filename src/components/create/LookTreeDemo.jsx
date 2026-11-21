import { useEffect, useMemo, useRef, useState } from "react";
import { LOOKS } from "@/data/looks";
import useInView from "@/hooks/useInView";
import { EMPTY_PATH, allPaths, resolvePath } from "@/services/treeService";
import LookTree from "./LookTree";
import "./create.css";

// how long each stage stays on screen: nothing picked, style, 2D / 3D, look (sample in full colour)
const STAGE_MS = [600, 800, 800, 3600];

/**
 * The look tree playing by itself (Home page): it picks a style, then 2D / 3D, then a look, shows that look's sample in colour,
 * and moves on to the next branch. It only plays while it is on screen. With "reduce motion" on, it shows one finished path.
 */
export default function LookTreeDemo({ styles }) {
  const box = useRef(null);
  const inView = useInView(box, { rootMargin: "-80px" });
  const paths = useMemo(() => allPaths(styles), [styles]);
  const still = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const [at, setAt] = useState({ path: 0, stage: still ? 3 : 0 });

  useEffect(() => {
    if (!inView || still || !paths.length) return undefined;
    const timer = setTimeout(() => setAt(({ path, stage }) => (stage < 3 ? { path, stage: stage + 1 } : { path: (path + 1) % paths.length, stage: 0 })), STAGE_MS[at.stage]);
    return () => clearTimeout(timer);
  }, [at, inView, still, paths.length]);

  const full = paths[at.path] || EMPTY_PATH;
  const value = { style: at.stage >= 1 ? full.style : null, dim: at.stage >= 2 ? full.dim : null, look: at.stage >= 3 ? full.look : null };
  const { style, dim, look } = resolvePath(styles, full);

  return (
    <div ref={box} className="tree-demo">
      <LookTree styles={styles} rootLabel="reelix" rootNote="Short or Video" value={value} />
      <p className="tree-demo__caption" aria-live="off">
        <strong>{[style?.label, at.stage >= 2 && dim?.label, at.stage >= 3 && look && (LOOKS[look.id]?.name || look.label)].filter(Boolean).join("  ›  ") || "Pick a style"}</strong>
        <span>{at.stage >= 3 ? look?.hint : "…"}</span>
      </p>
    </div>
  );
}
