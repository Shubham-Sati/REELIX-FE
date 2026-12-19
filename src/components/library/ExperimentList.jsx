import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { Badge, Card, Collapsible, CopyText, EmptyState, Markdown, Table } from "@/components/ui";
import { formatDate } from "@/utils/format";
import { EXPERIMENT_TYPES, experimentType } from "@/services/libraryService";
import "./library.css";

/** The table's columns; `byId` = the channels by id, for the "For" column. */
const columnsFor = (byId) => [
  { key: "title", header: "Experiment", wide: true, sortValue: (e) => e.title,
    render: (e) => (
      <span className="cell-video">
        {e.poster ? <img src={e.poster} alt="" loading="lazy" /> : <span className="cell-video__blank" />}
        <span>
          <strong>{e.title}</strong>
          <span className="muted mono">{e.id}</span>
        </span>
      </span>
    ) },
  { key: "for", header: "For", width: 132, nowrap: true, sortValue: (e) => e.channel || "",
    render: (e) => {
      if (!e.channel) return <Badge>All channels</Badge>;
      return <Badge tone="primary">{byId[e.channel]?.name || e.channel}</Badge>;
    } },
  { key: "type", header: "Type", nowrap: true, sortValue: (e) => experimentType(e), render: (e) => EXPERIMENT_TYPES.find((t) => t.id === experimentType(e))?.label },
  { key: "date", header: "Date", nowrap: true, sortValue: (e) => e.date, render: (e) => formatDate(e.date) },
  { key: "pictures", header: "Pictures", align: "right", sortValue: (e) => e.counts.pictures, render: (e) => e.counts.pictures },
  { key: "videos", header: "Videos", align: "right", sortValue: (e) => e.counts.videos, render: (e) => e.counts.videos },
  { key: "folder", header: "Folder", render: (e) => <CopyText text={e.folder} label={`docs/experiments/${e.id}`} maxWidth={260} /> },
];

/**
 * Every folder in REELIX/docs/experiments plus the loose notes (VERSIONS.md and friends). `channels` (the channel list) names the
 * channel an experiment was for; one with none is marked "All channels".
 */
export default function ExperimentList({ experiments, docs, channels = [] }) {
  const navigate = useNavigate();
  const columns = useMemo(() => columnsFor(Object.fromEntries(channels.map((c) => [c.id, c]))), [channels]);
  if (!experiments.length && !docs.length) return <EmptyState icon={FlaskConical} title="No experiments found" text="Experiments live in REELIX/docs/experiments, one folder each with a STATS.md." />;
  return (
    <div className="stack">
      <Table columns={columns} rows={experiments} rowKey={(e) => e.id} onRowClick={(e) => navigate(`/experiments/${e.id}`)} empty="No experiment matches the search and filters." />
      {docs.length > 0 && (
        <Card title="Notes" subtitle="Loose files in docs/experiments">
          <div className="stack">
            {docs.map((d) => (
              <Collapsible key={d.file} title={d.title} meta={d.file}>
                <Markdown text={d.text} />
              </Collapsible>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
