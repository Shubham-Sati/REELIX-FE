import { useParams } from "react-router-dom";
import { ArrowLeft, FolderX } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Badge, Button, Card, CopyText, EmptyState, Markdown, MediaGrid, Skeleton } from "@/components/ui";
import { useExperiment } from "@/hooks/useLibrary";
import { formatDate } from "@/utils/format";
import "./pages.css";

export default function ExperimentDetail() {
  const { id } = useParams();
  const { data: exp, status, error } = useExperiment(id);
  const back = <Button to="/library?tab=experiments" icon={ArrowLeft}>Experiments</Button>;

  if (!exp) {
    return status === "error"
      ? <EmptyState icon={FolderX} title="Experiment not found" text={error} action={back} />
      : <Skeleton height={360} radius="var(--radius-lg)" />;
  }
  const videos = exp.media.filter((m) => m.kind === "video");
  const pictures = exp.media.filter((m) => m.kind === "image");

  return (
    <>
      <PageHeader title={exp.title} subtitle={formatDate(exp.date)}
        badges={<><Badge>{pictures.length} pictures</Badge><Badge>{videos.length} videos</Badge></>}
        actions={<><CopyText text={exp.folder} label={`docs/experiments/${exp.id}`} maxWidth={300} />{back}</>} />
      {videos.length > 0 && (
        <Card title="Videos" subtitle="Hover to preview, click to open">
          <MediaGrid kind="video" items={videos} min={150} fit="contain" />
        </Card>
      )}
      {pictures.length > 0 && (
        <Card title="Pictures" subtitle={`${pictures.length} files`}>
          <MediaGrid items={pictures} min={120} fit="contain" />
        </Card>
      )}
      <Card title="Stats and notes" subtitle="STATS.md">
        {exp.notes ? <Markdown text={exp.notes} baseUrl={`/media/experiments/${encodeURIComponent(exp.id)}/`} /> : <p className="muted">This experiment has no STATS.md.</p>}
      </Card>
    </>
  );
}
