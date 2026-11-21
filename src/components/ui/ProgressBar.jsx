import cn from "@/utils/cn";
import "./ProgressBar.css";

/** Progress from 0 to 100. value = null shows a moving bar (working, amount not known yet). */
export default function ProgressBar({ value, label = "Progress", tone = "primary" }) {
  const known = typeof value === "number";
  return (
    <div className={cn("ui-progress", `ui-progress--${tone}`, !known && "is-unknown")} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? value : undefined}>
      <span style={known ? { width: `${Math.max(0, Math.min(100, value))}%` } : undefined} />
    </div>
  );
}
