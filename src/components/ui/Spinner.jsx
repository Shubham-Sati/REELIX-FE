import { Loader2 } from "lucide-react";

/** Turning circle for "working". Can be passed as the `icon` of a Button or Badge. */
export default function Spinner({ className, ...rest }) {
  return <Loader2 aria-hidden="true" {...rest} className={className ? `spin ${className}` : "spin"} />;
}
