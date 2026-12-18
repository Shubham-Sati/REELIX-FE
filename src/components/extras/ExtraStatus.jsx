import { useDispatch } from "react-redux";
import { CheckCircle2, CircleAlert, Square, X } from "lucide-react";
import { Badge, Button, Card, ProgressBar } from "@/components/ui";
import { clearExtra, stopExtra } from "@/redux/extrasSlice";
import { formatDuration } from "@/utils/format";

/** The running (or just ended) extra job as one card: progress with Stop, then how it ended. `show(job)` picks the jobs this page cares about. */
export default function ExtraStatus({ extra, show = () => true }) {
  const dispatch = useDispatch();
  const { job, action } = extra;
  if (job.state === "idle" || !show(job)) return null;
  const working = action.status === "working";
  const what = `${job.label}${job.count ? ` (${job.count})` : ""}${job.title ? `: ${job.title}` : ""}`;
  if (job.state === "running") {
    return (
      <Card title={what} subtitle={`Running for ${formatDuration(job.elapsedSec)}. It keeps running if you leave this page.`}
        actions={<Button size="sm" icon={Square} disabled={working} onClick={() => dispatch(stopExtra())}>Stop</Button>}>
        <div className="stack">
          <ProgressBar value={job.pct || null} label={job.label} />
          <span className="muted">{job.step}{job.pct ? ` · ${job.pct}%` : ""}</span>
        </div>
      </Card>
    );
  }
  const ok = job.state === "finished";
  return (
    <Card title={what} padded={false} subtitle={job.message}
      actions={(
        <span className="row-wrap">
          <Badge tone={ok ? "success" : job.state === "failed" ? "danger" : "neutral"} icon={ok ? CheckCircle2 : CircleAlert}>{ok ? "Done" : job.state === "failed" ? "Failed" : "Stopped"}</Badge>
          <Button size="sm" icon={X} title="Hide this message" disabled={working} onClick={() => dispatch(clearExtra())} />
        </span>
      )} />
  );
}
