import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, MinusCircle } from "lucide-react";
import { Badge, Card, CopyText, Segmented } from "@/components/ui";
import { STEP_ICONS } from "@/data/pipeline";
import cn from "@/utils/cn";
import StepBlocks from "./StepBlocks";
import "./library.css";

const STATUS = {
  done: { tone: "success", icon: CheckCircle2, label: "Done" },
  skipped: { tone: "neutral", icon: MinusCircle, label: "Not used by this look" },
  missing: { tone: "warning", icon: CircleDashed, label: "Not in the folder" },
};
const SHOW = [
  { value: "all", label: "All steps" },
  { value: "done", label: "Only steps that ran" },
];

/** Everything in a video folder, step by step, in the same order the REELIX pipeline runs. */
export default function PipelineView({ video }) {
  const [show, setShow] = useState("all");
  const [active, setActive] = useState(video.steps[0]?.key);
  const steps = useMemo(() => video.steps.filter((s) => show === "all" || s.status === "done"), [video.steps, show]);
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

  const jump = (key) => {
    setActive(key);
    document.getElementById(`step-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="pipe">
      <div className="pipe__strip">
        {video.phases.map((phase, p) => (
          <div key={phase} className="pipe__phase">
            <span className="pipe__phase-name">{p + 1}. {phase}</span>
            <div className="pipe__dots">
              {video.steps.filter((s) => s.phase === p).map((s) => (
                <button key={s.key} type="button" title={`${s.n}. ${s.title} (${STATUS[s.status].label})`} aria-label={`Step ${s.n}: ${s.title}`}
                  className={cn("pipe__dot", `is-${s.status}`, active === s.key && "is-active")} disabled={show === "done" && s.status !== "done"} onClick={() => jump(s.key)}>
                  {s.n}
                </button>
              ))}
            </div>
          </div>
        ))}
        <span className="grow" />
        <Segmented label="Which steps to show" options={SHOW} value={show} onChange={setShow} />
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
                  actions={<>{step.summary && <span className="step__summary">{step.summary}</span>}<Badge tone={status.tone} icon={status.icon}>{status.label}</Badge></>}>
                  {step.status !== "done" ? <p className="step-note">{step.note}</p> : (
                    <>
                      {step.outputs.length > 0 && (
                        <div className="step__files">
                          <span className="muted">Files</span>
                          {step.outputs.map((f) => <CopyText key={f} text={`${video.folder}/${f}`} label={f} maxWidth={230} />)}
                        </div>
                      )}
                      <StepBlocks blocks={step.blocks} ratio={ratio} />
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
