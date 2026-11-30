import { useParams } from "react-router-dom";
import { ArrowLeft, FolderX } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { AudioList, Badge, Button, Card, CopyText, EmptyState, Markdown, MediaGrid, Skeleton } from "@/components/ui";
import { useExperiment } from "@/hooks/useLibrary";
import { formatDate } from "@/utils/format";
import "./pages.css";

// Pictures are grouped by their top folder (e.g. "2-img2threejs/car.png" -> section "img2threejs"); files at the top of the
// experiment folder go in "Other pictures". A leading number ("2-") only sets the order and is not shown.
const folderOf = (m) => { const p = m.caption || m.name; return p.includes("/") ? p.split("/")[0] : "~"; };   // caption keeps the full path
const folderLabel = (key) => {
  if (key === "~") return "Other pictures";
  const t = key.replace(/^\d+-/, "").replace(/-/g, " ");
  return /^[a-z]+(\s|$)/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t;   // "free kits" -> "Free kits"; names like "img2threejs" keep their spelling
};
const fileName = (m) => ({ ...m, caption: m.name, name: m.name.split("/").pop() });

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
  const pictures = exp.media.filter((m) => m.kind === "image").map(fileName);
  const audio = exp.media.filter((m) => m.kind === "audio").map(fileName);   // voice tests: listen in the page
  const sections = new Set(pictures.map(folderOf)).size;

  return (
    <>
      <PageHeader title={exp.title} subtitle={formatDate(exp.date)}
        badges={<><Badge>{pictures.length} pictures</Badge><Badge>{videos.length} videos</Badge>{audio.length > 0 && <Badge>{audio.length} audio</Badge>}</>}
        actions={<><CopyText text={exp.folder} label={`docs/experiments/${exp.id}`} maxWidth={300} />{back}</>} />
      {audio.length > 0 && (
        <Card title="Audio" subtitle={`${audio.length} files: press play to listen`}>
          <AudioList items={audio} />
        </Card>
      )}
      {videos.length > 0 && (
        <Card title="Videos" subtitle="Hover to preview, click to open">
          <MediaGrid kind="video" items={videos} min={150} fit="contain" />
        </Card>
      )}
      {pictures.length > 0 && (
        <Card title="Pictures" subtitle={sections > 1 ? `${pictures.length} files in ${sections} sections, one per folder` : `${pictures.length} files`}>
          <MediaGrid items={pictures} min={120} fit="contain" groupBy={sections > 1 ? folderOf : undefined} groupLabel={folderLabel} />
        </Card>
      )}
      <Card title="Stats and notes" subtitle="STATS.md">
        {exp.notes ? <Markdown text={exp.notes} baseUrl={`/media/experiments/${encodeURIComponent(exp.id)}/`} /> : <p className="muted">This experiment has no STATS.md.</p>}
      </Card>
    </>
  );
}
