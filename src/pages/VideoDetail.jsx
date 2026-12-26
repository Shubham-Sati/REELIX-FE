import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, FileText, FolderX, Images, ListOrdered, Play, Scissors, ScrollText } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Badge, Button, Card, CopyButton, CopyText, EmptyState, KeyValue, Markdown, MediaGrid, ScoreBadge, Skeleton, Spinner, Tabs, VideoPlayer } from "@/components/ui";
import RunControls from "@/components/create/RunControls";
import RunStatus from "@/components/create/RunStatus";
import { RUN_STATES, runLabel, runStateOf } from "@/data/runStates";
import PipelineView from "@/components/library/PipelineView";
import StoryView from "@/components/library/StoryView";
import DeleteVideoButton from "@/components/library/DeleteVideoButton";
import PublishButton from "@/components/library/PublishButton";
import { platformNames } from "@/data/publish";
import UploadText from "@/components/library/UploadText";
import CutClips from "@/components/extras/CutClips";
import PublishedLink from "@/components/library/PublishedLink";
import ClipSet from "@/components/extras/ClipSet";
import ExtraStatus from "@/components/extras/ExtraStatus";
import UploadKit from "@/components/extras/UploadKit";
import { useClips, useExtra } from "@/hooks/useExtras";
import { loadClips } from "@/redux/extrasSlice";
import PictureTries from "@/components/library/PictureTries";
import { tabOfFormat } from "@/data/nav";
import { followedSteps } from "@/services/pipelineService";
import { useVideo } from "@/hooks/useLibrary";
import { useChannelFromUrl } from "@/hooks/useChannels";
import { channelPath, videoPath } from "@/services/channelService";
import useScrollHandOff from "@/hooks/useScrollHandOff";
import { loadVideo } from "@/redux/librarySlice";
import { openRun, selectRun, startRun } from "@/redux/studioSlice";
import { lookName, styleName } from "@/data/looks";
import { formatBytes, formatCount, formatDate, formatDuration, formatScore } from "@/utils/format";
import "./pages.css";

const TAB_IDS = ["pipeline", "story", "pictures", "notes", "clips"];
const CONTAIN = new Set(["Characters", "Foreground layers"]); // groups whose pictures are not video-shaped

/** A video's own page, under its channel (/channels/:channelId/videos/:id, 19 Dec 2026). Its channel becomes the open one. */
export default function VideoDetail() {
  const { channelId, id } = useParams();
  const { search, hash } = useLocation();
  useChannelFromUrl(channelId);
  const [params, setParams] = useSearchParams();
  const tab = TAB_IDS.includes(params.get("tab")) ? params.get("tab") : "pipeline";
  const { data: video, status, error } = useVideo(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const makingThis = run.state === "running" && run.id === id;
  const aside = useRef(null);
  useScrollHandOff(aside, Boolean(video)); // the player column scrolls by itself on a short window: at its end the page carries on
  const [cutting, setCutting] = useState(false);
  // thumbnail choices, the Hindi version and clips of THIS video: when such a job ends, read the new files
  const extra = useExtra((job) => { if (job.videoId === id) { dispatch(loadVideo(id)); dispatch(loadClips()); } });
  const clipSets = useClips({ all: true }).items.filter((c) => c.source?.videoId === id && (c.clips.length || c.state === "failed"));
  const lastRunHere = run.id === id && ["running", "failed", "stopped"].includes(run.state); // show the working status on this page

  // while this video is being made, re-read its folder so new files show up step by step
  useEffect(() => {
    if (!makingThis) return undefined;
    const timer = setInterval(() => dispatch(loadVideo(id)), 8000);
    return () => { clearInterval(timer); dispatch(loadVideo(id)); };
  }, [makingThis, dispatch, id]);

  if (!video) {
    return status === "error"
      ? <EmptyState icon={FolderX} title="Video not found" text={error} action={<Button to={channelPath(channelId)} icon={ArrowLeft}>Back to the channel</Button>} />
      : <div className="detail"><Skeleton height={420} radius="var(--radius-lg)" /><Skeleton height={420} radius="var(--radius-lg)" /></div>;
  }

  // the address names another channel than the video's own (an old or hand-made link): go to the right one
  if ((video.channel || "default") !== channelId) return <Navigate replace to={videoPath(video, `${search}${hash}`)} />;

  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";
  // while it is being made, steps read "running now" / "waiting" instead of "not in the folder"
  const live = makingThis && run.steps?.length ? Object.fromEntries(run.steps.map((s) => [s.key, s.status])) : null;
  const withLive = live ? video.steps.map((s) => ({ ...s, status: live[s.key] || s.status })) : video.steps;
  // only the steps this video follows (its look decides), numbered 1, 2, 3 ...
  const shown = { ...video, ...followedSteps(withLive, video.phases, { finished: video.status === "finished" }) };
  const done = shown.steps.filter((s) => s.status === "done").length;
  const pictureCount = video.gallery.reduce((n, g) => n + g.items.length, 0);
  const isShort = video.format === "short", canClip = video.status === "finished" && !isShort;   // clips are cut from videos only (the user, 15 Dec 2026)
  const tabs = [
    { id: "pipeline", label: "Step by step", icon: ListOrdered, count: done === shown.steps.length ? `${done} steps` : `${done}/${shown.steps.length}` },
    { id: "story", label: "Story", icon: ScrollText, count: `${video.story.lines.length} lines` },
    { id: "pictures", label: "All pictures", icon: Images, count: pictureCount },
    { id: "notes", label: "Upload", icon: FileText, count: video.notes.length },
    ...(isShort && !clipSets.length ? [] : [{ id: "clips", label: "Clips", icon: Scissors, count: clipSets.reduce((n, c) => n + c.clips.length, 0) }]),   // Shorts have no clips (an older set still shows)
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
    ["Published", video.publish?.published ? `${formatDate((video.publish.at || "").slice(0, 10))}${video.publish.platforms?.length ? `, ${platformNames(video.publish.platforms)}` : ""}` : "no"],
    // from the REELIX database, when it has them: Claude usage of the runs it saw, and what the caches gave back
    ...(video.usage ? [["Claude usage", `${video.usage.runs} agent runs, ${formatCount(video.usage.output)} tokens written, ${formatCount(video.usage.input + video.usage.cacheWrite + video.usage.cacheRead)} read`]] : []),
    ...(video.cache?.voice ? [["Voice cache", `${video.cache.voice.hits} of ${video.cache.voice.hits + video.cache.voice.misses} lines reused`]] : []),
  ];

  return (
    <>
      <PageHeader title={video.title} subtitle={video.about}
        badges={<><Badge tone="primary">{lookName(video.look)}</Badge><Badge>{video.status}</Badge>{video.publish?.published && <Badge tone="success" icon={CheckCircle2}>Published</Badge>}<PublishedLink video={video} variant="ghost" /><ScoreBadge score={video.score} /></>}
        actions={(
          <>
            {canClip && <Button icon={Scissors} title="Cut short vertical clips from this video" onClick={() => setCutting(true)}>Cut clips</Button>}
            <PublishButton video={video} />
            <DeleteVideoButton video={video} text onDeleted={() => navigate(channelPath(channelId, tabOfFormat(video.format)))} />
            <CopyText text={video.folder} label={`videos/${video.id}`} maxWidth={280} />
            {makingThis && <Button variant="primary" icon={run.waiting ? undefined : Spinner} onClick={() => dispatch(openRun())}>{runLabel(run)}</Button>}
            {!lastRunHere && video.status !== "finished" && (
              <Button variant="primary" icon={Play} disabled={run.state === "running"} title={run.state === "running" ? "Another video is being made" : "Carry on from the last finished step"}
                onClick={() => dispatch(startRun({ continueId: video.id }))}>Resume making</Button>
            )}
            <Button to={channelPath(channelId, tabOfFormat(video.format))} icon={ArrowLeft}>{video.format === "video" ? "Videos" : "Shorts"}</Button>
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
            <Card title={makingThis ? (run.waiting?.script ? "Waiting for you to approve the script" : run.waiting?.characters ? "Waiting for you to approve the characters" : run.waiting?.photos ? "Waiting for your photos" : run.waiting ? "Waiting for the usage limit" : "Being made now") : `Last run: ${RUN_STATES[runStateOf(run)].label.toLowerCase()}`}
              subtitle={makingThis ? (run.external ? "Started in a terminal: stop it there with Ctrl-C. Finished steps are kept." : "This keeps running if you close the page or restart the app. Stop keeps the finished steps.") : "Finished steps are kept. Resume carries on from the next one."}
              actions={<RunControls run={run} />}>
              <RunStatus run={run} heading={false} />
            </Card>
          )}

          <ExtraStatus extra={extra} show={(job) => job.videoId === id} />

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

          {tab === "notes" && video.publish?.published && (
            <Card title="Already published" padded={false} subtitle={`Marked on ${formatDate((video.publish.at || "").slice(0, 10))}${video.publish.platforms?.length ? ` (${platformNames(video.publish.platforms)})` : ""}. Do not upload it again.`}
              actions={<><PublishedLink video={video} /><Badge tone="success" icon={CheckCircle2}>Published</Badge></>} />
          )}
          {tab === "notes" && video.status === "finished" && <UploadKit video={video} />}
          {tab === "notes" && video.upload && <UploadText langs={video.upload} />}
          {tab === "notes" && (video.notes.length
            ? video.notes.filter((n) => !(video.upload && /^youtube(\.hi)?\.md$/.test(n.file))).map((n) => (
              <Card key={n.file} title={n.title} subtitle={n.file} actions={<CopyButton text={n.text} variant="secondary">Copy</CopyButton>}>
                <Markdown text={n.text} />
              </Card>
            ))
            : <EmptyState icon={FileText} title="No notes in this folder" />)}

          {tab === "clips" && (clipSets.length
            ? clipSets.map((c) => <ClipSet key={c.id} set={c} showSource={false} />)
            : <EmptyState icon={Scissors} title="No clips from this video yet" text="Cut clips picks the best moments and cuts each as a short vertical clip."
              action={canClip && <Button variant="primary" icon={Scissors} onClick={() => setCutting(true)}>Cut clips</Button>} />)}
        </div>
      </div>
      {cutting && <CutClips video={video} onClose={() => { setCutting(false); setParams({ tab: "clips" }); }} />}
    </>
  );
}
