import { useEffect, useState } from "react";

/** Counts from 0 up to `target` once `start` is true. Jumps straight to the number if the user asked for less motion. */
export default function useCountUp(target, start = true, ms = 1100) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(target); return undefined; }
    let frame;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      setValue(target * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, start, ms]);
  return value;
}
