import { useState } from "react";
import { useDispatch } from "react-redux";
import { CheckCircle2, CircleAlert, Search, Square, X } from "lucide-react";
import { Badge, Button, Card, Modal, ProgressBar, Segmented, TextField } from "@/components/ui";
import { clearIdeaFind, startIdeaFind, stopIdeaFind } from "@/redux/librarySlice";
import { useChannels, useCurrentChannel } from "@/hooks/useChannels";
import { formatDuration } from "@/utils/format";

const COUNTS = [3, 5, 10].map((n) => ({ value: n, label: String(n) }));
// random ideas (the CLI searches on its own) or ONE in-depth idea about the user's topic + notes (20 Dec 2026)
const MODES = [{ value: "random", label: "Random ideas" }, { value: "notes", label: "One idea from my notes" }];
// the CLI's own guess (REELIX/cli/viral-ideas.mjs stages): ~40 s YouTube search + 150 s + 8 s per idea for Claude
const guessMin = (n, deep) => Math.round((40 + (deep ? 300 : 150 + n * 8)) / 60);

/**
 * "Find new ideas" on the Ideas tab (roadmap #29): the same search as `reelix viral-ideas [n] [topic]`, started from the app.
 * Shows a button, then the search's progress (with Stop), then how it ended. `find` = useIdeaFind() from the list that holds it
 * (the list stays mounted, so it sees the search end and reloads the ideas).
 * The search is for the open channel: no topic = its niche, and the new list is saved for it (`reelix viral-ideas --channel`).
 */
export default function FindIdeas({ find }) {
  const dispatch = useDispatch();
  const { status, action } = find;
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(5);
  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState("random");
  const [notes, setNotes] = useState("");
  const deep = mode === "notes";
  const blocked = deep && (!topic.trim() || !notes.trim());   // a deep idea needs both
  const working = action.status === "working";
  const channel = useCurrentChannel();
  const own = channel.isDefault ? null : channel;
  const searchFor = useChannels().items.find((c) => c.id === status.channel);   // the channel a running search is for
  const forText = searchFor && !searchFor.isDefault ? ` for ${searchFor.name}` : "";

  const start = () => dispatch(startIdeaFind(deep ? { count: 1, topic: topic.trim(), notes: notes.trim(), channel: channel.id } : { count, topic: topic.trim(), channel: channel.id })).unwrap().then(() => setOpen(false)).catch(() => {});
  const dialog = open && (
    <Modal title={`Find new ideas${own ? ` for ${own.name}` : ""}`} subtitle={deep ? "Claude researches your topic in depth and writes one idea that covers only what your notes ask for." : "Searches YouTube for what gets views now, then Claude writes and scores ideas."} size="sm" onClose={() => setOpen(false)}
      footer={(
        <>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" icon={Search} disabled={working || blocked} onClick={start}>{deep ? "Find 1 idea" : `Find ${count} ideas`}</Button>
        </>
      )}>
      <div className="stack">
        <Segmented label="What to find" options={MODES} value={mode} onChange={setMode} />
        {!deep && (
          <div className="stack find-ideas__row">
            <span className="muted">How many ideas</span>
            <Segmented label="How many ideas" options={COUNTS} value={count} onChange={setCount} />
          </div>
        )}
        <TextField label={deep ? "Topic" : "Topic (optional)"} value={topic} onChange={setTopic} maxLength={80} placeholder={deep ? "for example: lion vs wolf" : "for example: space history"}
          hint={deep ? "What the one idea is about." : own ? `Leave it empty for ${own.name}'s niche${own.niche ? `: ${own.niche}` : ""}.` : "Leave it empty for your channel niche (REELIX/config/voice.md)."} />
        {deep && (
          <TextField label="Notes" multiline rows={4} value={notes} onChange={setNotes} maxLength={600}
            placeholder="for example: their food, how they hunt, their behaviour"
            hint="Only what you write here is researched and covered. The idea can become a Short or a video later." />
        )}
        <p className="muted">Takes about {guessMin(count, deep)} minutes and uses some Claude usage. No video is made.{deep ? " Every fact gets a source." : " Ideas already saved or made are not repeated."}</p>
        {action.error && <p className="find-ideas__error"><CircleAlert size={13} aria-hidden="true" /> {action.error}</p>}
      </div>
    </Modal>
  );

  if (status.state === "running") {
    return (
      <Card title={status.deep ? `Researching one idea about ${status.topic}${forText}` : `Finding ${status.count} ideas${status.topic ? ` about ${status.topic}` : " in the niche"}${forText}`} subtitle={`Running for ${formatDuration(status.elapsedSec)}`}
        actions={<Button size="sm" icon={Square} disabled={working} onClick={() => dispatch(stopIdeaFind())}>Stop</Button>}>
        <div className="stack">
          <ProgressBar value={status.pct || null} label="Finding ideas" />
          <span className="muted">{status.step}{status.pct ? ` · ${status.pct}%` : ""}{status.left ? ` · about ${status.left} left` : ""}</span>
        </div>
      </Card>
    );
  }

  const ended = ["finished", "failed", "stopped"].includes(status.state);
  return (
    <>
      <span className="row-wrap find-ideas">
        {ended && (
          <>
            <Badge tone={status.state === "finished" ? "success" : status.state === "failed" ? "danger" : "neutral"} icon={status.state === "finished" ? CheckCircle2 : CircleAlert}>
              {status.state === "finished" ? "Done" : status.state === "failed" ? "Failed" : "Stopped"}
            </Badge>
            <span className="muted find-ideas__msg" title={status.message}>{status.message}</span>
            <Button size="sm" icon={X} title="Hide this message" onClick={() => dispatch(clearIdeaFind())} />
          </>
        )}
        <Button size="sm" variant="primary" icon={Search} onClick={() => setOpen(true)}>Find new ideas</Button>
      </span>
      {dialog}
    </>
  );
}
