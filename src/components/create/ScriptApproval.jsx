import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BookOpenText, Check, PenLine } from "lucide-react";
import { Badge, Button, Card, Markdown, TextField } from "@/components/ui";
import { answerScript, selectAction } from "@/redux/studioSlice";
import "./create.css";

/**
 * Step "You approve the script" (Puppet 2D): the run waits here, with no timer, until the script is approved.
 * Every line shows who speaks, the feeling and where it is from in the book. "Ask for changes" sends the words to the script writer,
 * and the new script comes back here. Shown inside RunStatus while run.script is set.
 */
export default function ScriptApproval({ request }) {
  const dispatch = useDispatch();
  const action = useSelector(selectAction);
  const [asking, setAsking] = useState(false);
  const [notes, setNotes] = useState("");
  const busy = action.status === "working";
  const send = (answer) => dispatch(answerScript({ answer, notes, hash: request.hash }));
  return (
    <div className="photos">
      <p className="photos__banner"><BookOpenText size={14} aria-hidden="true" />
        <span>Read the script and approve it · nothing else is made before that{request.round > 1 ? ` · version ${request.round}` : ""}</span>
      </p>
      <Card title={request.title} subtitle={[request.titleEn, request.book, `${request.words} words, about ${request.seconds} s`].filter(Boolean).join(" · ")}>
        <ol className="script-ok">
          {request.lines.map((l) => (
            <li key={l.n} className="script-ok__line">
              <span className="script-ok__who"><Badge tone={l.speaker === "Narrator" ? "neutral" : "primary"}>{l.speaker}</Badge>
                <span className="muted">{[l.emotion, l.pace && l.pace !== "normal" ? l.pace : ""].filter(Boolean).join(", ")}</span></span>
              <span className="script-ok__text" lang="hi">{l.text}</span>
              <span className="script-ok__source muted">{l.source}</span>
            </li>
          ))}
        </ol>
      </Card>
      {request.changes && <Card title="What was changed"><Markdown text={request.changes} /></Card>}
      {request.check && <Card title="Please check"><Markdown text={request.check} /></Card>}
      {request.warnings.length > 0 && <p className="photos__note">{request.warnings.join(" · ")}</p>}
      {asking && <TextField label="What should change?" value={notes} onChange={setNotes} multiline rows={3} maxLength={4000} autoFocus placeholder="e.g. Line 4 is too hard, say it in simpler words" />}
      {action.error && <p className="photos__note">{action.error}</p>}
      <div className="photos__actions">
        {asking ? (
          <>
            <Button disabled={busy} onClick={() => setAsking(false)}>Cancel</Button>
            <Button variant="primary" icon={PenLine} disabled={busy || notes.trim().length < 3} onClick={() => send("changes")}>Send changes</Button>
          </>
        ) : (
          <>
            <Button icon={PenLine} disabled={busy} onClick={() => setAsking(true)}>Ask for changes</Button>
            <Button variant="primary" icon={Check} disabled={busy} onClick={() => send("approve")}>Approve</Button>
          </>
        )}
      </div>
    </div>
  );
}
