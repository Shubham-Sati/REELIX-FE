import { useEffect, useMemo, useRef, useState } from "react";
import { ChartLinkContext } from "@/context/ChartLinkContext";
import cn from "@/utils/cn";
import "./ChartGroup.css";

const same = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

/**
 * Links the charts inside it. Charts that say what each mark is about (`links`, for example video ids) light up together:
 * point at a video in one chart and the same video grows in every chart, the rest fade. A click keeps it lit, and while
 * it is kept, pointing at other marks does nothing (so the picked one is never lost by moving the mouse). A click on
 * another mark picks that one; a click on the same mark, on empty space, anywhere outside a chart's plot, or Esc, lets go
 * (controls marked data-chart-keep, like a chart card's own buttons, do not).
 *  hint: the line shown while nothing is picked (say what pointing and clicking do).
 *  selection(ids, clear): what to show in that line while something is picked (its name, a link to it, a Clear button).
 */
export default function ChartGroup({ hint, selection, className, children }) {
  const [hover, setHover] = useState(null); // { ids, source }
  const [picked, setPicked] = useState(null);

  const lockedRef = useRef(false);
  lockedRef.current = Boolean(picked);

  // A pick wins over pointing: while something is picked, moving the mouse over the charts changes nothing.
  const current = picked || hover;
  const value = useMemo(() => ({
    active: current ? { ids: new Set(current.ids), source: current.source, hovering: !picked } : null,
    locked: Boolean(picked),
    hover: (ids, source) => { if (!lockedRef.current) setHover(ids?.length ? { ids, source } : null); },
    pick: (ids, source) => { setHover(null); setPicked((was) => (!ids?.length || (was && same(was.ids, ids)) ? null : { ids, source })); },
    clear: () => setPicked(null),
  }), [current, picked]);

  useEffect(() => {
    if (!picked) return undefined;
    const onClick = (e) => { if (!e.target.closest?.("[data-chart-keep]")) setPicked(null); };
    const onKey = (e) => { if (e.key === "Escape") setPicked(null); };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, [picked]);

  return (
    <ChartLinkContext.Provider value={value}>
      <div className={cn("ui-chartgroup", className)}>
        {(hint || selection) && (
          <div className={cn("ui-chartgroup__bar", picked && "is-picked")} data-chart-keep aria-live="polite">
            {picked && selection ? selection(picked.ids, value.clear) : hint}
          </div>
        )}
        {children}
      </div>
    </ChartLinkContext.Provider>
  );
}
