import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { CopyText, EmptyState, Segmented } from "@/components/ui";
import IdeaCard from "./IdeaCard";
import "./library.css";

const SHOW = [
  { value: "waiting", label: "Not made yet" },
  { value: "made", label: "Made" },
  { value: "all", label: "All ideas" },
];

/** Saved ideas (from `reelix viral-ideas`), best score first. Ideas that already have a finished video move to "Made" and leave the "Not made yet" list. */
export default function IdeaList({ ideas, total }) {
  const [show, setShow] = useState("waiting");
  const list = show === "all" ? ideas : ideas.filter((d) => (show === "made" ? d.status === "made" : d.status !== "made"));
  const findMore = <span className="row-wrap idea-more"><span className="muted">Find new ideas in the terminal:</span><CopyText text="reelix viral-ideas" /></span>;

  if (!total) return <EmptyState icon={Lightbulb} title="No saved ideas yet" text="Ideas are found and scored by reelix from what is getting views right now." action={findMore} />;
  return (
    <div className="stack">
      <div className="row-wrap">
        <Segmented label="Which ideas to show" options={SHOW} value={show} onChange={setShow} />
        <span className="muted num">{list.length} of {total}</span>
        <span className="grow" />
        {findMore}
      </div>
      {!list.length && <EmptyState icon={Lightbulb} title="No idea matches" text={show === "made" ? "No saved idea has a finished video yet, or the search hides them." : "Every saved idea here already has a video, or the search hides them. Try All ideas."} />}
      {list.map((d) => <IdeaCard key={d.name} idea={d} />)}
    </div>
  );
}
