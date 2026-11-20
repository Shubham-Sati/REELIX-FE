import { useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, FolderX, Images, ListOrdered } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Badge, Button, Card, CopyButton, CopyText, EmptyState, KeyValue, Markdown, MediaGrid, ScoreBadge, Skeleton, Tabs, VideoPlayer } from "@/components/ui";
import PipelineView from "@/components/library/PipelineView";
import { useVideo } from "@/hooks/useLibrary";
import { lookName, styleName } from "@/data/looks";
import { formatBytes, formatDate, formatDuration, formatScore } from "@/utils/format";
import "./pages.css";

const TAB_IDS = ["pipeline", "pictures", "notes"];
const CONTAIN = new Set(["Characters", "Foreground layers"]); // groups whose pictures are not video-shaped

export default function VideoDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = TAB_IDS.includes(params.get("tab")) ? params.get("tab") : "pipeline";
  const { data: video, status, error } = useVideo(id);

  if (!video) {
    return status === "error"
      ? <EmptyState icon={FolderX} title="Video not found" text={error} action={<Button to="/library" icon={ArrowLeft}>Back to the library</Button>} />
      : <div className="detail"><Skeleton height={420} radius="var(--radius-lg)" /><Skeleton height={420} radius="var(--radius-lg)" /></div>;
  }

  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";
  const done = video.steps.filter((s) => s.status === "done").length;
  const pictureCount = video.gallery.reduce((n, g) => n + g.items.length, 0);
  const tabs = [
    { id: "pipeline", label: "Step by step", icon: ListOrdered, count: `${done}/${video.steps.length}` },
    { id: "pictures", label: "All pictures", icon: Images, count: pictureCount },
    { id: "notes", label: "Notes", icon: FileText, count: video.notes.length },
  ];
  const facts = [
    ["Look", lookName(video.look)],
    ["Style", styleName(video.style)],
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
        actions={<><CopyText text={video.folder} label={`videos/${video.id}`} maxWidth={280} /><Button to="/library" icon={ArrowLeft}>Library</Button></>} />

      <div className="detail">
        <aside className="detail__aside">
          {video.video
            ? <VideoPlayer src={video.video} poster={video.thumbnail} ratio={ratio} />
            : <EmptyState title="No final video yet" text="final.mp4 appears here when the render step finishes." />}
          <Card title="Facts">
            <KeyValue items={facts} />
          </Card>
        </aside>

        <div className="detail__main">
          <Tabs tabs={tabs} value={tab} onChange={(t) => setParams({ tab: t })} label="Video sections" />

          {tab === "pipeline" && <PipelineView video={video} />}

          {tab === "pictures" && (video.gallery.length
            ? video.gallery.map((g) => (
              <Card key={g.title} title={g.title} subtitle={`${g.items.length} files`}>
                <MediaGrid items={g.items} min={112} ratio={CONTAIN.has(g.title) ? "3 / 4" : ratio} fit={CONTAIN.has(g.title) ? "contain" : "cover"} />
              </Card>
            ))
            : <EmptyState icon={Images} title="No pictures in this folder" />)}

          {tab === "notes" && (video.notes.length
            ? video.notes.map((n) => (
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
