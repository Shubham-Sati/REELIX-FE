import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, ChevronsDownUp, ChevronsUpDown, CircleDashed, Clock, MinusCircle, Pause } from "lucide-react";
import { Badge, Button, Card, CopyText, Spinner, StepDots } from "@/components/ui";
import { STEP_ICONS } from "@/data/pipeline";
import cn from "@/utils/cn";
import StepBlocks from "./StepBlocks";
import "./library.css";

const STATUS = {
  done: { tone: "success", icon: CheckCircle2, label: "Done" },
  skipped: { tone: "neutral", icon: MinusCircle, label: "Not used by this look" },
  missing: { tone: "neutral", icon: CircleDashed, label: "Not made yet" },
  paused: { tone: "warning", icon: Pause, label: "Paused: usage limit" }, // the current step while the run waits for the limit
  running: { tone: "primary", icon: Spinner, label: "Running now" }, // only while the video is being made
  waiting: { tone: "neutral", icon: Clock, label: "Waiting" },
};
const NOTES = { running: "This step is running now. Its files show up here as they are made.", paused: "This step is next. The run is waiting for the Claude usage limit to reset, then carries on by itself.", waiting: "Waiting for the steps before it." };
const ran = (s) => s.status === "done" || s.status === "running" || s.status === "paused";
const STEP_MAX_HEIGHT = 440; // a step card never grows taller than this: longer content scrolls inside the card

/**
 * Everything in a video folder, step by step, in the same order the REELIX pipeline runs.
 * video.steps holds only the steps this video follows, already numbered (services/pipelineService.js followedSteps).
 */
export default function PipelineView({ video }) {
  const [active, setActive] = useState(video.steps[0]?.key);
  const [closed, setClosed] = useState(() => new Set()); // keys of the steps that are folded shut
  const fold = (key, open) => setClosed((old) => { const next = new Set(old); if (open) next.delete(key); else next.add(key); return next; });
  const allClosed = video.steps.length > 0 && video.steps.every((s) => closed.has(s.key));
  const steps = video.steps;
  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";

  // light up the step that is on screen
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (top) setActive(top.target.dataset.step);
    }, { rootMargin: "-130px 0px -55% 0px" });
    document.querySelectorAll("[data-step]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [steps]);

  // a link like ...?tab=pipeline#step-voice opens the page at that step
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash.startsWith("#step-")) return;
    setActive(hash.slice(6));
    setClosed((old) => { const next = new Set(old); next.delete(hash.slice(6)); return next; }); // a linked step opens
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  const jump = (key) => {
    setActive(key);
    fold(key, true); // jumping to a folded step opens it
    document.getElementById(`step-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="pipe">
      <div className="pipe__strip">
        <StepDots phases={video.phases} steps={video.steps} active={active} onPick={jump} />
        <span className="grow" />
        <Button variant="ghost" icon={allClosed ? ChevronsUpDown : ChevronsDownUp} onClick={() => setClosed(allClosed ? new Set() : new Set(video.steps.map((s) => s.key)))}>
          {allClosed ? "Open all" : "Close all"}
        </Button>
      </div>

      <ol className="pipe__list">
        {steps.map((step, i) => {
          const Icon = STEP_ICONS[step.key] || CheckCircle2;
          const status = STATUS[step.status];
          const newPhase = i === 0 || steps[i - 1].phase !== step.phase;
          return (
            <li key={step.key} id={`step-${step.key}`} data-step={step.key} className="pipe__item">
              {newPhase && <h2 className="pipe__phase-title">{step.phase + 1}. {video.phases[step.phase]}</h2>}
              <article className={cn("step", `is-${step.status}`)}>
                <div className="step__rail"><span className="step__icon"><Icon size={14} aria-hidden="true" /></span></div>
                <Card className="step__card" title={`${step.n}. ${step.title}`} subtitle={step.tool}
                  collapsible open={!closed.has(step.key)} onToggle={(open) => fold(step.key, open)} maxHeight={STEP_MAX_HEIGHT}
                  actions={<>{step.summary && <span className="step__summary">{step.summary}</span>}<Badge tone={status.tone} icon={status.icon}>{status.label}</Badge></>}>
                  {!ran(step) || (step.status !== "done" && !step.blocks.length) ? <p className="step-note">{NOTES[step.status] || step.note}</p> : (
                    <>
                      {step.outputs.length > 0 && (
                        <div className="step__files">
                          <span className="muted">Files</span>
                          {step.outputs.map((f) => <CopyText key={f} text={`${video.folder}/${f}`} label={f} maxWidth={230} />)}
                        </div>
                      )}
                      <StepBlocks blocks={step.blocks} ratio={ratio} tableMaxHeight={null} />
                    </>
                  )}
                </Card>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
