import { Loader2 } from "lucide-react";

/**
 * Turning circle for "working". Can be passed as the `icon` of a Button or Badge.
 * ring: a full circle the same size and thickness as lucide's Circle (faint), with a bright arc turning on it,
 * so it lines up with Circle icons next to it (used by StepProgress). Off by default.
 */
export default function Spinner({ className, ring = false, ...rest }) {
  const cls = className ? `spin ${className}` : "spin";
  if (!ring) return <Loader2 aria-hidden="true" {...rest} className={cls} />;
  const { size = 24, strokeWidth = 2, ...other } = rest;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" aria-hidden="true" {...other} className={cls}>
      <circle cx="12" cy="12" r="10" opacity="0.3" />
      <path d="M12 2a10 10 0 0 1 10 10a10 10 0 0 1-10 10" />
    </svg>
  );
}
