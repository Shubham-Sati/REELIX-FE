import { Badge } from "@/components/ui";
import { optStatus } from "@/data/optimizations";

/** The status of an optimization (Testing, Next, Idea, Done, Rejected) as a badge with its icon. */
export default function OptStatusBadge({ status }) {
  const s = optStatus(status);
  return <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge>;
}
