import { useDispatch, useSelector } from "react-redux";
import { Button, Modal } from "@/components/ui";
import { RUN_STATES, runStateOf } from "@/data/runStates";
import { clearRun, closeDialog, selectAction, selectRun } from "@/redux/studioSlice";
import RunControls from "./RunControls";
import RunStatus from "./RunStatus";
import "./create.css";
import { videoPath } from "@/services/channelService";

/** Live progress of the video being made: percent, time left, every step with its own progress, and the latest output. */
export default function RunDialog() {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const action = useSelector(selectAction);
  const close = () => dispatch(closeDialog());
  const state = RUN_STATES[runStateOf(run)];
  if (!state) return null;
  const running = run.state === "running";
  const openVideo = run.id ? <Button to={videoPath({ id: run.id, channel: run.channel })} onClick={close} variant={run.state === "finished" ? "primary" : "secondary"}>{run.state === "finished" ? "Open the video" : "Open its page"}</Button> : null;

  const footer = running ? (
    <>
      <RunControls run={run} />
      <span className="grow" />
      {openVideo}
      <Button variant="primary" onClick={close}>{run.external ? "Close" : "Hide, keep making"}</Button>
    </>
  ) : (
    <>
      <Button variant="ghost" disabled={action.status === "working"} onClick={() => dispatch(clearRun())}>Dismiss</Button>
      <span className="grow" />
      {openVideo}
      <RunControls run={run} />
    </>
  );

  return (
    <Modal size="lg" onClose={close} footer={footer} title={run.waiting?.script ? "Your script is ready to read" : run.waiting?.characters ? "Your new characters are ready to see" : run.waiting ? (run.waiting.photos ? "Waiting for your photos" : "Waiting for the usage limit") : running ? "Making your video" : `Last run: ${state.label.toLowerCase()}`}
      subtitle={running ? "You can close this window. The video keeps being made, and the laptop stays awake." : undefined}>
      <RunStatus run={run} error={action.error} onNavigate={close} />
    </Modal>
  );
}
