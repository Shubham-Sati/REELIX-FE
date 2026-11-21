import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CircleStop, Play } from "lucide-react";
import { Button } from "@/components/ui";
import { selectAction, startRun, stopRun } from "@/redux/studioSlice";
import "./create.css";

/**
 * Stop and Resume for a run. Used in the progress dialog and on the video's own page.
 *  - while it is being made: Stop (asks once to confirm). Finished steps are kept.
 *  - after it stopped or failed: Resume, which carries on from the next unfinished step.
 * A run started in a terminal cannot be stopped from here (it is stopped there with Ctrl-C).
 */
export default function RunControls({ run, size }) {
  const dispatch = useDispatch();
  const working = useSelector(selectAction).status === "working";
  const [asking, setAsking] = useState(false);

  if (run.state === "running") {
    if (run.external) return null;
    if (!asking) return <Button size={size} icon={CircleStop} onClick={() => setAsking(true)}>Stop</Button>;
    return (
      <span className="run__confirm">
        <span>Stop now? Finished steps are kept and you can resume later.</span>
        <Button size={size} onClick={() => setAsking(false)}>Keep going</Button>
        <Button size={size} variant="danger" icon={CircleStop} disabled={working} onClick={() => { dispatch(stopRun()); setAsking(false); }}>Stop it</Button>
      </span>
    );
  }
  if ((run.state === "stopped" || run.state === "failed") && run.id) {
    return <Button size={size} variant="primary" icon={Play} disabled={working} title="Carries on from the next unfinished step" onClick={() => dispatch(startRun({ continueId: run.id }))}>Resume</Button>;
  }
  return null;
}
