import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle2, ExternalLink, Play, RotateCcw, Sparkles, TrendingUp } from "lucide-react";
import { Badge, Button, Card, CopyText } from "@/components/ui";
import { STYLES, lookName } from "@/data/looks";
import { runLabel } from "@/data/runStates";
import { openCreate, openRun, selectBusy, selectRun, startRun } from "@/redux/studioSlice";
import { selectIdeas } from "@/redux/librarySlice";
import { formatCount, formatDate } from "@/utils/format";
import DeleteIdeaButton from "./DeleteIdeaButton";
import "./library.css";
import { videoPath } from "@/services/channelService";

const scoreTone = (score) => (score >= 75 ? "success" : score >= 55 ? "warning" : "neutral");

/**
 * One saved idea: score, hook, why it should work, the proof behind it, and a button that opens Create with step 1 filled in.
 * An idea that already has a video is marked "video made" and lists the video(s), also when they were made under another name.
 * It stays in the Made list and can be made again with "Create again".
 */
export default function IdeaCard({ idea, fresh = false }) {
  const dispatch = useDispatch();
  const busy = useSelector(selectBusy);
  const run = useSelector(selectRun);
  const tagLabels = useSelector(selectIdeas).tags;   // the fixed tag list [{ id, label }]
  // also true while a second video of this idea (name-2 ...) is being made
  const makingThis = busy && (run.name === idea.name || Boolean(run.name?.startsWith(`${idea.name}-`)) || idea.videos.some((v) => v.id === run.id));

  const blocked = busy ? "Another video is being made" : undefined;
  let action;
  if (makingThis) action = <Button size="sm" onClick={() => dispatch(openRun())}>{runLabel(run)}</Button>;
  else if (idea.status === "made") {
    // made ideas stay in the Made list; they can still be made again (another look, or the other format)
    action = (
      <>
        <Button size="sm" to={videoPath({ id: idea.videoId, channel: idea.channel })} icon={Play}>Open the video</Button>
        <Button size="sm" icon={RotateCcw} disabled={busy} title={blocked || "Make another video from this idea. The first one is kept."} onClick={() => dispatch(openCreate({ idea }))}>Create again</Button>
      </>
    );
  } else if (idea.status === "started") action = <Button size="sm" variant="primary" icon={Play} disabled={busy} title={blocked || "Carries on from the next unfinished step"} onClick={() => dispatch(startRun({ continueId: idea.videoId }))}>Resume</Button>;
  else action = <Button size="sm" variant="primary" icon={Sparkles} disabled={busy} title={blocked} onClick={() => dispatch(openCreate({ idea }))}>Create this</Button>;

  return (
    <Card title={idea.title} subtitle={`Saved ${formatDate(idea.saved)} · ${idea.topic}`}
      actions={(
        <>
          {fresh && <Badge tone="primary" icon={Sparkles} title="Found by the last search">new</Badge>}
          <Badge tone={scoreTone(idea.score)} icon={TrendingUp} title="Idea score out of 100">{idea.score}/100</Badge>
          <Badge tone="primary">{idea.format === "video" ? "Video 16:9" : "Short 9:16"}</Badge>
          <Badge>{STYLES[idea.style] || idea.style}</Badge>
          {(idea.tags || []).map((t) => <Badge key={t} title="What this idea is about">{tagLabels.find((x) => x.id === t)?.label || t}</Badge>)}
          {idea.status === "made" && <Badge tone="success" icon={CheckCircle2}>video made</Badge>}
          {idea.status === "started" && <Badge tone="warning">started</Badge>}
          {action}
          {!makingThis && <DeleteIdeaButton idea={idea} />}
        </>
      )}>
      <div className="idea">
        {idea.hook && <p className="story__hook">{idea.hook}</p>}
        <dl className="idea__facts">
          <div><dt>About</dt><dd>{idea.about}</dd></div>
          {idea.why && <div><dt>Why it should work</dt><dd>{idea.why}</dd></div>}
          {idea.evidence.length > 0 && (
            <div>
              <dt>Proof</dt>
              <dd className="idea__proof">
                {idea.evidence.map((e) => (
                  <span key={e.url || e.title}>
                    {e.views > 0 && <strong className="num">{formatCount(e.views)} views{e.viewsPerDay ? ` (${formatCount(e.viewsPerDay)}/day)` : ""}</strong>}
                    {e.url ? <a href={e.url} target="_blank" rel="noreferrer noopener">{e.title || e.url} <ExternalLink size={11} aria-hidden="true" /></a> : <span>{e.title}</span>}
                  </span>
                ))}
              </dd>
            </div>
          )}
          {idea.videos.length > 0 && (
            <div>
              <dt>{idea.status === "made" ? "Made as" : "Started as"}</dt>
              <dd className="idea__proof">
                {idea.videos.map((v) => (
                  <span key={v.id}>
                    <Link to={videoPath(v)}>{v.title}</Link>
                    <Badge tone="primary">{lookName(v.look)}</Badge>
                    {!v.finished && <Badge tone="warning">not finished</Badge>}
                    {v.how === "story" && <span className="muted">same story, different name</span>}
                  </span>
                ))}
              </dd>
            </div>
          )}
          <div><dt>Name</dt><dd><CopyText text={idea.name} maxWidth={320} /></dd></div>
        </dl>
      </div>
    </Card>
  );
}
