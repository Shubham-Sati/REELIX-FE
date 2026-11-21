import { useEffect } from "react";

const scrollsY = (node) => { const o = getComputedStyle(node).overflowY; return o === "auto" || o === "scroll"; };
/** Has this box real room left to scroll in the direction of dy? Less than 1px does not count (see below). */
const hasRoom = (node, dy) => {
  const max = node.scrollHeight - node.clientHeight;
  if (max <= 1) return false;
  return dy > 0 ? node.scrollTop < max - 1 : node.scrollTop > 1;
};

/**
 * Makes a box that scrolls by itself pass the scroll on when it reaches its end: first to the next scrolling box around
 * it that still has room, otherwise to the page.
 *
 * Why it is needed: the browser normally does this by itself, but not reliably. On a 2x screen the content of a box often
 * ends on a half pixel, the box then believes it has 0.5px left, keeps swallowing the wheel and the page never moves.
 * A box inside this one that still has room keeps the scroll, so nested boxes work as expected.
 * While a dialog has locked the page (body overflow hidden), nothing is passed on to the page.
 *
 * Use it on every element that gets `overflow-y: auto` with a fixed or maximum height: const ref = useRef(null);
 * useScrollHandOff(ref); <div ref={ref} ...>. `enabled = false` switches it off.
 */
export default function useScrollHandOff(ref, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // zoom or a sideways scroll: leave it
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * el.clientHeight : e.deltaY;
      for (let n = e.target; n && n !== el; n = n.parentElement) if (scrollsY(n) && hasRoom(n, dy)) return; // a box inside still has room
      if (hasRoom(el, dy)) return; // this box still has room: the browser scrolls it
      let outer = el.parentElement;
      while (outer && !(scrollsY(outer) && hasRoom(outer, dy))) outer = outer.parentElement;
      if (!outer && document.body.style.overflow === "hidden") return; // a dialog is open: the page stays where it is
      e.preventDefault();
      (outer || window).scrollBy({ top: dy, left: 0, behavior: "auto" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, enabled]);
}
