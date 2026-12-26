import { ArrowRight } from "lucide-react";
import { Badge, Button, CodeBlock, Collapsible, CopyText, KeyValue, ProgressBar, StepProgress } from "@/components/ui";
import { STEP_ABOUT } from "@/data/pipeline";
import { lookName } from "@/data/looks";
import { RUN_STATES, runStateOf } from "@/data/runStates";
import { followedSteps } from "@/services/pipelineService";
import PhotoRequest from "./PhotoRequest";
import CharacterApproval from "./CharacterApproval";
import ScriptApproval from "./ScriptApproval";
import "./create.css";
import { videoPath } from "@/services/channelService";

const STATUS_WORDS = { done: "Done", running: "Running now", paused: "Paused: waiting for the Claude usage limit (or for you)", waiting: "Waiting for the steps before it", missing: "Not made yet", skipped: "Not used by this look" };

/** What opens under a step when it is clicked: what the step does, its state and times, what it made, and a way to see its files. */
function StepDetail({ step, run, onNavigate }) {
  const facts = [
    ["What it does", STEP_ABOUT[step.key] || "-"],
    ["Made by", step.tool],
    ["State", step.status === "running" ? "Running now" : STATUS_WORDS[step.status] || step.status],
    step.status === "running" && ["Time", `${step.elapsed} so far, ${step.time}`],
    step.status === "paused" && ["Time", `${step.time}. Waiting time is not counted as work.`],
    step.status === "done" && step.time && ["Time", step.time],
    step.usual && step.status !== "done" && ["Usually takes", step.usual],
    step.summary && ["Result", step.summary],
    step.outputs?.length > 0 && ["Files", <span key="files" className="row-wrap">{step.outputs.map((f) => <CopyText key={f} text={`${run.folder}/${f}`} label={f} maxWidth={220} />)}</span>],
  ].filter(Boolean);
  return (
    <div className="run-step">
      <KeyValue items={facts} />
      {run.id && ["done", "running", "paused"].includes(step.status) && (
        <Button size="sm" to={videoPath({ id: run.id, channel: run.channel }, `?tab=pipeline#step-${step.key}`)} iconRight={ArrowRight} onClick={onNavigate}>See what this step made</Button>
      )}
    </div>
  );
}

/**
 * The working status of a run: percent, time left, the step running now, every step as a dot (done / running / waiting),
 * and the latest output. Used in the progress dialog and at the top of the video's own page.
 * `heading` = show the title row (the video page already has its own title). onNavigate runs when a link inside is used.
 */
export default function RunStatus({ run, error, heading = true, onNavigate }) {
  const state = RUN_STATES[runStateOf(run)];
  if (!state) return null;
  const running = run.state === "running";
  const paused = Boolean(run.waiting); // alive, but waiting for the Claude usage limit to reset
  // only the steps this video follows, numbered 1, 2, 3 ... (the same list as on the video's Step by step tab)
  const { steps, phases } = followedSteps(run.steps, run.phases, { finished: run.state === "finished" });
  const done = steps.filter((s) => s.status === "done").length;
  const waiting = steps.filter((s) => s.status === "waiting").length;
  const runningNow = steps.filter((s) => s.status === "running").length || 1; // REELIX Phase 2 experiment: several steps can run at once
  const todo = steps.filter((s) => s.status !== "done").length;
  return (
    <div className="run">
      {heading && (
        <div className="run__top">
          <div className="grow">
            <p className="run__title">{run.title}</p>
            <p className="run__meta">{[run.format === "video" ? "Video 16:9" : run.format === "short" ? "Short 9:16" : "", run.look && lookName(run.look), run.id].filter(Boolean).join(" · ")}</p>
          </div>
          <Badge tone={state.tone} icon={state.icon}>{state.label}</Badge>
        </div>
      )}

      <ProgressBar value={run.pct} tone={state.bar} label="Video progress" />
      <div className="run__line">
        <span className="run__pct num">{run.pct == null ? "…" : `${run.pct}%`}</span>
        <span className="run__step grow">
          {paused && run.waiting.script ? "Waiting for you: read the script below and approve it."
            : paused && run.waiting.characters ? "Waiting for you: look at the new characters below and approve them."
            : paused && run.waiting.photos ? `Waiting for your character photos. With no change, it carries on at ${run.waiting.until}.`
            : paused ? `Waiting for the Claude usage limit. It carries on by itself at ${run.waiting.until}.`
            : running ? [run.step, ...(run.others || [])].filter(Boolean).join("  +  ") || (run.external ? "Running in a terminal" : "Starting") : `of the work was done`}
        </span>
        {run.left && <span className="muted num">about {run.left} of work left</span>}
      </div>

      {run.script && <ScriptApproval key={run.script.hash} request={run.script} />}
      {run.characters && <CharacterApproval key={run.characters.hash} request={run.characters} />}
      {run.photos && <PhotoRequest request={run.photos} />}

      {steps.length > 0 && (
        <>
          <p className="run__counts muted num">{done} steps done{paused ? ` · 1 paused · ${waiting} waiting` : running ? ` · ${runningNow} running · ${waiting} waiting` : todo ? ` · ${todo} still to do` : ""} · click a step for more</p>
          <StepProgress phases={phases} steps={steps} detail={(step) => <StepDetail step={step} run={run} onNavigate={onNavigate} />} />
        </>
      )}
      {(run.message || error) && <p className={`run__message${run.state === "failed" || error ? " is-bad" : ""}`}>{error || run.message}</p>}
      {run.tail?.length > 0 && (
        <Collapsible title="Latest output" meta="what the terminal would show">
          <CodeBlock title="reelix" text={run.tail.join("\n")} maxHeight={220} />
        </Collapsible>
      )}
    </div>
  );
}
