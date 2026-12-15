import { useDispatch, useSelector } from "react-redux";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button, Spinner } from "@/components/ui";
import { runLabel } from "@/data/runStates";
import { openRun, selectRun } from "@/redux/studioSlice";

const LABELS = {
  finished: { icon: CheckCircle2, text: "Video finished" },
  failed: { icon: XCircle, text: "Run failed" },
  stopped: { icon: AlertTriangle, text: "Run stopped" },
};

/** Small button in the top bar while a video is being made (or just ended). Click it to open the progress panel. */
export default function RunPill() {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  if (!run.state || run.state === "idle") return null;
  const running = run.state === "running";
  const done = LABELS[run.state];
  return (
    <Button className="run-pill" icon={running ? (run.waiting ? Clock : Spinner) : done.icon} onClick={() => dispatch(openRun())} title={run.title}
      aria-label={`${running ? runLabel(run) : done.text}: ${run.title || ""}`}>
      <span className="run-pill__label">{running ? runLabel(run) : done.text}</span>
    </Button>
  );
}
