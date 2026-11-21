import cn from "@/utils/cn";
import "./StepDots.css";

const WORDS = { done: "done", running: "running now", paused: "paused", waiting: "waiting", skipped: "not used by this look", missing: "not made yet" };

/**
 * Numbered dots for the pipeline steps, grouped by phase.
 * steps: [{ key, n, title, phase, status }], status: done | running | paused | waiting | skipped | missing.
 * onPick makes the dots clickable; `active` lights one up; `disabled(step)` switches a dot off.
 */
export default function StepDots({ phases, steps, active, onPick, disabled }) {
  return (
    <div className="ui-dots">
      {phases.map((phase, p) => (
        <div key={phase} className="ui-dots__phase">
          <span className="ui-dots__name">{p + 1}. {phase}</span>
          <div className="ui-dots__row">
            {steps.filter((s) => s.phase === p).map((s) => {
              const label = `${s.n}. ${s.title} (${WORDS[s.status] || s.status})`;
              const classes = cn("ui-dots__dot", `is-${s.status}`, active === s.key && "is-active");
              return onPick
                ? <button key={s.key} type="button" className={classes} title={label} aria-label={label} disabled={disabled?.(s)} onClick={() => onPick(s.key)}>{s.n}</button>
                : <span key={s.key} className={classes} title={label} role="img" aria-label={label}>{s.n}</span>;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
