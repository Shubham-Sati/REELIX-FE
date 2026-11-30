import { useState } from "react";
import { Check, ChevronRight, Circle, Minus, Pause } from "lucide-react";
import cn from "@/utils/cn";
import Spinner from "./Spinner";
import "./StepProgress.css";

const WORDS = { done: "done", running: "working", paused: "paused", waiting: "waiting", skipped: "not used", missing: "not made yet" };
const Working = (props) => <Spinner ring {...props} />;   // same size and thickness as the Circle of the steps still to come
const ICONS = { done: Check, running: Working, paused: Pause, waiting: Circle, skipped: Minus, missing: Circle };

/**
 * The pipeline as a list, like the panel in the terminal: each step has an icon, a name, its own progress bar, percent and time.
 * Click a step to open more about it: `detail(step)` returns what to show there.
 * steps: [{ key, n, title, phase, status, pct, time }], status: done | running | paused | waiting | skipped | missing.
 * paused = the current step, but the run is on hold (it shows in the warning colour, never as "working").
 * hideSkipped leaves out the steps this look does not use and says how many there were.
 */
export default function StepProgress({ phases, steps, detail, hideSkipped = true }) {
  const [open, setOpen] = useState(null);
  const shown = hideSkipped ? steps.filter((s) => s.status !== "skipped") : steps;
  const hidden = steps.length - shown.length;
  return (
    <div className="ui-sp">
      {phases.map((phase, p) => {
        const rows = shown.filter((s) => s.phase === p);
        if (!rows.length) return null;
        const allDone = rows.every((s) => s.status === "done");
        return (
          <section key={phase} className="ui-sp__phase">
            <h4 className={cn("ui-sp__phase-name", allDone && "is-done")}>
              {allDone ? <Check size={12} aria-hidden="true" /> : <ChevronRight size={12} aria-hidden="true" />}
              Step {p + 1} · {phase}
            </h4>
            {rows.map((s) => {
              const Icon = ICONS[s.status] || Circle;
              const isOpen = open === s.key;
              return (
                <div key={s.key} className={cn("ui-sp__item", `is-${s.status}`, isOpen && "is-open")}>
                  <button type="button" className="ui-sp__row" aria-expanded={isOpen} disabled={!detail} onClick={() => setOpen(isOpen ? null : s.key)}>
                    <span className="ui-sp__icon"><Icon size={12} aria-hidden="true" /></span>
                    <span className="ui-sp__name">{s.n}. {s.title}</span>
                    <span className="ui-sp__bar" role="progressbar" aria-label={`${s.title}: ${WORDS[s.status]}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.pct ?? 0}>
                      <span style={{ width: `${s.pct ?? 0}%` }} />
                    </span>
                    <span className="ui-sp__pct num">{s.pct == null ? "" : `${s.pct}%`}</span>
                    <span className="ui-sp__time num">{s.status === "done" ? s.time || "done" : s.time || WORDS[s.status]}</span>
                    {detail && <ChevronRight size={12} aria-hidden="true" className="ui-sp__chev" />}
                  </button>
                  {isOpen && detail && <div className="ui-sp__detail">{detail(s)}</div>}
                </div>
              );
            })}
          </section>
        );
      })}
      {hidden > 0 && <p className="ui-sp__hidden">{hidden} steps are not used by this look, so they are not listed.</p>}
    </div>
  );
}
