import { useState } from "react";
import { useSelector } from "react-redux";
import { Lightbulb } from "lucide-react";
import { EmptyState, Segmented } from "@/components/ui";
import { useIdeaFind } from "@/hooks/useLibrary";
import { selectIdeas } from "@/redux/librarySlice";
import FindIdeas from "./FindIdeas";
import IdeaCard from "./IdeaCard";
import "./library.css";

const SHOW = [
  { value: "waiting", label: "Not made yet" },
  { value: "made", label: "Made" },
  { value: "all", label: "All ideas" },
  { value: "yours", label: "Your ideas" },
];

const pick = (ideas, show) =>
  show === "all" ? ideas
  : show === "yours" ? ideas.filter((d) => d.source === "user" && d.status !== "made")   // a made idea moves to the Made tab
  : ideas.filter((d) => (show === "made" ? d.status === "made" : d.status !== "made"));

/** Your ideas: one titled group per list topic (e.g. "Hidden engineering around us"), groups in the order they were saved. */
function byTopic(list) {
  const groups = new Map();
  for (const d of [...list].sort((a, b) => a.saved.localeCompare(b.saved) || a.file.localeCompare(b.file))) {
    if (!groups.has(d.topic)) groups.set(d.topic, []);
    groups.get(d.topic).push(d);
  }
  return [...groups].map(([topic, items]) => [topic, items.sort((a, b) => b.score - a.score)]);
}

/** Saved ideas (from `reelix viral-ideas`, or "Find new ideas" here), best score first. Ideas from the last search carry a "new" badge. Ideas that already have a finished video move to "Made" and leave the "Not made yet" list. "Your ideas" shows the lists the user gave (source "user"), made or not, grouped by topic. */
export default function IdeaList({ ideas, total }) {
  const [show, setShow] = useState("waiting");
  const [tag, setTag] = useState("all");   // one tag from REELIX/config/idea-tags.json, or all
  const tags = useSelector(selectIdeas).tags;
  const shown = pick(ideas, show);   // the tab's ideas; the tag row counts and filters inside them
  const list = tag === "all" ? shown : shown.filter((d) => (d.tags || []).includes(tag));
  const tagOptions = [{ value: "all", label: `All ${shown.length}` }, ...tags.map((t) => ({ value: t.id, label: `${t.label} ${shown.filter((d) => (d.tags || []).includes(t.id)).length}` }))];
  const findState = useIdeaFind();   // polls the search and reloads the ideas when it ends
  const find = findState.status;
  const searching = find.state === "running";
  const fresh = new Set(find.state === "finished" ? find.names || [] : []);
  const findMore = <FindIdeas find={findState} />;
  const card = (d) => <IdeaCard key={d.name} idea={d} fresh={fresh.has(d.name)} />;
  const empty = show === "made" ? "No saved idea has a finished video yet, or the search hides them."
    : show === "yours" ? "No idea of your own is waiting: none is saved yet (an ideas/*.json with \"source\": \"user\"), all are made (see Made), or the search hides them."
    : "Every saved idea here already has a video, or the search hides them. Try All ideas.";

  if (!total) return searching ? findMore : <EmptyState icon={Lightbulb} title="No saved ideas yet" text="Ideas are found and scored by reelix from what is getting views right now." action={findMore} />;
  return (
    <div className="stack">
      {searching && findMore}
      <div className="row-wrap">
        <Segmented label="Which ideas to show" options={SHOW} value={show} onChange={setShow} />
        <span className="muted num">{list.length} of {total}</span>
        <span className="grow" />
        {!searching && findMore}
      </div>
      {tags.length > 0 && <Segmented className="idea-tags" label="What the ideas are about" options={tagOptions} value={tag} onChange={setTag} />}
      {!list.length && <EmptyState icon={Lightbulb} title="No idea matches" text={tag === "all" ? empty : "No idea in this list carries this tag. Pick another tag, or All."} />}
      {show === "yours"
        ? byTopic(list).map(([topic, items]) => [<h3 key={`h-${topic}`} className="idea-group">{topic} <span className="muted num">{items.length}</span></h3>, ...items.map(card)])
        : list.map(card)}
    </div>
  );
}
