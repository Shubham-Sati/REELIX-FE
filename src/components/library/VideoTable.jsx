import PublishedLink from "./PublishedLink";
import { useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Badge, CopyText, ScoreBadge, Table } from "@/components/ui";
import { lookName, styleName } from "@/data/looks";
import { formatBytes, formatDate, formatDuration } from "@/utils/format";
import DeleteVideoButton from "./DeleteVideoButton";
import "./library.css";
import { videoPath } from "@/services/channelService";

const COLUMNS = [
  { key: "title", header: "Video", sortValue: (v) => v.title, wide: true,
    render: (v) => (
      <span className="cell-video">
        {v.poster ? <img src={v.poster} alt="" loading="lazy" /> : <span className="cell-video__blank" />}
        <span>
          <strong>{v.title}</strong>
          <span className="muted mono">{v.name}</span>
        </span>
      </span>
    ) },
  { key: "look", header: "Look", sortValue: (v) => lookName(v.look), nowrap: true, render: (v) => <Badge tone="primary">{lookName(v.look)}</Badge> },
  { key: "style", header: "Style", sortValue: (v) => v.style, nowrap: true, render: (v) => styleName(v.style) },
  { key: "length", header: "Length", align: "right", sortValue: (v) => v.durationSec, render: (v) => formatDuration(v.durationSec) },
  { key: "score", header: "Score", sortValue: (v) => v.score, render: (v) => <ScoreBadge score={v.score} /> },
  { key: "pictures", header: "Pictures", align: "right", sortValue: (v) => v.counts.pictures, render: (v) => v.counts.pictures },
  { key: "size", header: "Size", align: "right", sortValue: (v) => v.videoBytes, nowrap: true, render: (v) => formatBytes(v.videoBytes) },
  { key: "date", header: "Made", sortValue: (v) => v.date, nowrap: true, render: (v) => formatDate(v.date) },
  { key: "published", header: "Published", sortValue: (v) => v.publish?.at || "", nowrap: true,
    render: (v) => (v.publish?.published ? <><Badge tone="success" icon={CheckCircle2}>{formatDate((v.publish.at || "").slice(0, 10))}</Badge> <PublishedLink video={v} compact variant="ghost" /></> : <span className="muted">no</span>) },
  { key: "folder", header: "Folder", render: (v) => <CopyText text={v.folder} label={`videos/${v.id}`} maxWidth={210} /> },
  { key: "delete", header: "", render: (v) => <DeleteVideoButton video={v} /> },
];

/** The same videos as the grid, as a dense table you can sort. */
export default function VideoTable({ videos }) {
  const navigate = useNavigate();
  return <Table columns={COLUMNS} rows={videos} rowKey={(v) => v.id} onRowClick={(v) => navigate(videoPath(v))} empty="No video matches these filters." />;
}
