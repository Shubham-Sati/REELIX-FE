import { Check } from "lucide-react";
import cn from "@/utils/cn";
import "./Steps.css";

/** "Step 1 of 3" header for a multi-step form. steps: labels in order; current: index of the step on screen. */
export default function Steps({ steps, current }) {
  return (
    <ol className="ui-steps">
      {steps.map((label, i) => (
        <li key={label} className={cn("ui-steps__step", i === current && "is-current", i < current && "is-done")} aria-current={i === current ? "step" : undefined}>
          <span className="ui-steps__num">{i < current ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}
