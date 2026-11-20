import { useEffect, useState } from "react";

/** True while the element is on screen. once: true keeps it true after the first time. */
export default function useInView(ref, { once = false, rootMargin = "0px" } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); if (once) observer.disconnect(); }
      else if (!once) setInView(false);
    }, { rootMargin });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, once, rootMargin]);
  return inView;
}
