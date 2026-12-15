import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, FolderX, Images, ListOrdered, Play, ScrollText } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Badge, Button, Card, CopyButton, CopyText, EmptyState, KeyValue, Markdown, MediaGrid, ScoreBadge, Skeleton, Spinner, Tabs, VideoPlayer } from "@/components/ui";
import RunControls from "@/components/create/RunControls";
import RunStatus from "@/components/create/RunStatus";
import { RUN_STATES, runLabel, runStateOf } from "@/data/runStates";
import PipelineView from "@/components/library/PipelineView";
import StoryView from "@/components/library/StoryView";
import DeleteVideoButton from "@/components/library/DeleteVideoButton";
import UploadText from "@/components/library/UploadText";
import PictureTries from "@/components/library/PictureTries";
import { tabOfFormat } from "@/data/nav";
import { followedSteps } from "@/services/pipelineService";
import { useVideo } from "@/hooks/useLibrary";
import useScrollHandOff from "@/hooks/useScrollHandOff";
import { loadVideo } from "@/redux/librarySlice";
import { openRun, selectRun, startRun } from "@/redux/studioSlice";
import { lookName, styleName } from "@/data/looks";
import { formatBytes, formatDate, formatDuration, formatScore } from "@/utils/format";
import "./pages.css";

const TAB_IDS = ["pipeline", "story", "pictures", "notes"];
const CONTAIN = new Set(["Characters", "Foreground layers"]); // groups whose pictures are not video-shaped

export default function VideoDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = TAB_IDS.includes(params.get("tab")) ? params.get("tab") : "pipeline";
  const { data: video, status, error } = useVideo(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const makingThis = run.state === "running" && run.id === id;
  const aside = useRef(null);
  useScrollHandOff(aside, Boolean(video)); // the player column scrolls by itself on a short window: at its end the page carries on
  const lastRunHere = run.id === id && ["running", "failed", "stopped"].includes(run.state); // show the working status on this page

  // while this video is being made, re-read its folder so new files show up step by step
  useEffect(() => {
    if (!makingThis) return undefined;
    const timer = setInterval(() => dispatch(loadVideo(id)), 8000);
    return () => { clearInterval(timer); dispatch(loadVideo(id)); };
  }, [makingThis, dispatch, id]);

  if (!video) {
    return status === "error"
      ? <EmptyState icon={FolderX} title="Video not found" text={error} action={<Button to="/library" icon={ArrowLeft}>Back to the library</Button>} />
      : <div className="detail"><Skeleton height={420} radius="var(--radius-lg)" /><Skeleton height={420} radius="var(--radius-lg)" /></div>;
  }

  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";
  // while it is being made, steps read "running now" / "waiting" instead of "not in the folder"
  const live = makingThis && run.steps?.length ? Object.fromEntries(run.steps.map((s) => [s.key, s.status])) : null;
  const withLive = live ? video.steps.map((s) => ({ ...s, status: live[s.key] || s.status })) : video.steps;
  // only the steps this video follows (its look decides), numbered 1, 2, 3 ...
  const shown = { ...video, ...followedSteps(withLive, video.phases, { finished: video.status === "finished" }) };
  const done = shown.steps.filter((s) => s.status === "done").length;
  const pictureCount = video.gallery.reduce((n, g) => n + g.items.length, 0);
  const tabs = [
    { id: "pipeline", label: "Step by step", icon: ListOrdered, count: done === shown.steps.length ? `${done} steps` : `${done}/${shown.steps.length}` },
    { id: "story", label: "Story", icon: ScrollText, count: `${video.story.lines.length} lines` },
    { id: "pictures", label: "All pictures", icon: Images, count: pictureCount },
    { id: "notes", label: "Upload", icon: FileText, count: video.notes.length },
  ];
  const facts = [
    ["Look", lookName(video.look)],
    ["Style", styleName(video.style)],
    ["Voice", { classic: "Classic (Kokoro)", chatterbox: "Expressive A (Chatterbox)", qwen: "Expressive B (Qwen3-TTS)" }[video.voiceEngine] || video.voiceEngine],
    ["Length", formatDuration(video.durationSec)],
    ["Size", video.width ? `${video.width} x ${video.height}` : "-"],
    ["Score", video.firstScore != null && video.firstScore !== video.score ? `${formatScore(video.firstScore)} before fixes, ${formatScore(video.score)} after` : formatScore(video.score)],
    ["Made", formatDate(video.date)],
    ["File", formatBytes(video.videoBytes)],
    ["Shots", `${video.counts.shots} shots, ${video.counts.pictures} pictures, ${video.counts.clips} clips`],
  ];

  return (
    <>
      <PageHeader title={video.title} subtitle={video.about}
        badges={<><Badge tone="primary">{lookName(video.look)}</Badge><Badge>{video.status}</Badge><ScoreBadge score={video.score} /></>}
        actions={(
          <>
            <DeleteVideoButton video={video} text onDeleted={() => navigate(`/library?tab=${tabOfFormat(video.format)}`)} />
            <CopyText text={video.folder} label={`videos/${video.id}`} maxWidth={280} />
            {makingThis && <Button variant="primary" icon={run.waiting ? undefined : Spinner} onClick={() => dispatch(openRun())}>{runLabel(run)}</Button>}
            {!lastRunHere && video.status !== "finished" && (
              <Button variant="primary" icon={Play} disabled={run.state === "running"} title={run.state === "running" ? "Another video is being made" : "Carry on from the last finished step"}
                onClick={() => dispatch(startRun({ continueId: video.id }))}>Resume making</Button>
            )}
            <Button to={`/library?tab=${tabOfFormat(video.format)}`} icon={ArrowLeft}>{video.format === "video" ? "Videos" : "Shorts"}</Button>
          </>
        )} />

      <div className="detail">
        <aside className="detail__aside" ref={aside}>
          {video.video
            ? <VideoPlayer src={video.video} poster={video.thumbnail} ratio={ratio} />
            : <EmptyState icon={makingThis ? Spinner : undefined} title={makingThis ? "Being made" : "No final video yet"} text="final.mp4 appears here when the render step finishes." />}
          <Card title="Facts">
            <KeyValue items={facts} />
          </Card>
        </aside>

        <div className="detail__main">
          {lastRunHere && (
            <Card title={makingThis ? (run.waiting?.photos ? "Waiting for your photos" : run.waiting ? "Waiting for the usage limit" : "Being made now") : `Last run: ${RUN_STATES[runStateOf(run)].label.toLowerCase()}`}
              subtitle={makingThis ? (run.external ? "Started in a terminal: stop it there with Ctrl-C. Finished steps are kept." : "This keeps running if you close the page or restart the app. Stop keeps the finished steps.") : "Finished steps are kept. Resume carries on from the next one."}
              actions={<RunControls run={run} />}>
              <RunStatus run={run} heading={false} />
            </Card>
          )}

          <Tabs sticky tabs={tabs} value={tab} onChange={(t) => setParams({ tab: t })} label="Video sections" />

          {tab === "pipeline" && <PipelineView video={shown} />}

          {tab === "story" && <StoryView video={video} />}

          {tab === "pictures" && <PictureTries tries={video.tries} videoId={video.id} ratio={ratio} />}
          {tab === "pictures" && (video.gallery.length
            ? video.gallery.filter((g) => !(video.tries?.shots?.length && g.title === "Shot pictures")).map((g) => (
              <Card key={g.title} title={g.title} subtitle={`${g.items.length} files`}>
                <MediaGrid items={g.items} min={112} ratio={CONTAIN.has(g.title) ? "3 / 4" : ratio} fit={CONTAIN.has(g.title) ? "contain" : "cover"} />
              </Card>
            ))
            : <EmptyState icon={Images} title="No pictures in this folder" />)}

          {tab === "notes" && video.upload && <UploadText langs={video.upload} />}
          {tab === "notes" && (video.notes.length
            ? video.notes.filter((n) => !(video.upload && /^youtube(\.hi)?\.md$/.test(n.file))).map((n) => (
              <Card key={n.file} title={n.title} subtitle={n.file} actions={<CopyButton text={n.text} variant="secondary">Copy</CopyButton>}>
                <Markdown text={n.text} />
              </Card>
            ))
            : <EmptyState icon={FileText} title="No notes in this folder" />)}
        </div>
      </div>
    </>
  );
}
