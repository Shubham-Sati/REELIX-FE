import { useNavigate } from "react-router-dom";
import { CheckCircle2, CircleDashed, FlaskConical, Gauge, XCircle } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import OptStatusBadge from "@/components/library/OptStatusBadge";
import { Card, CopyText, EmptyState, Markdown, Skeleton, StatTile, Table } from "@/components/ui";
import { useOptimizations } from "@/hooks/useLibrary";
import { formatDate } from "@/utils/format";
import "./pages.css";

// REELIX/optimizations: every change to the main pipeline, with its numbers before and after.
// "Next to do" = idea, next or testing; "Done" = done or rejected (the server sends them in that order).
const OPEN_COLUMNS = [
  { key: "title", header: "Optimization", wide: true, sortValue: (o) => o.title, title: (o) => o.title, render: (o) => <strong>{o.title}</strong> },
  { key: "status", header: "Status", width: 100, nowrap: true, sortValue: (o) => o.status, render: (o) => <OptStatusBadge status={o.status} /> },
  { key: "area", header: "Area", width: 200, title: (o) => o.area, render: (o) => o.area || "-" },
  { key: "next", header: "Next step", wide: true, title: (o) => o.next, render: (o) => o.next || "-" },
  { key: "created", header: "Started", width: 100, nowrap: true, sortValue: (o) => o.created, render: (o) => formatDate(o.created) },
];
const DONE_COLUMNS = [
  { key: "title", header: "Optimization", wide: true, sortValue: (o) => o.title, title: (o) => o.title, render: (o) => <strong>{o.title}</strong> },
  { key: "status", header: "Result", width: 100, nowrap: true, sortValue: (o) => o.status, render: (o) => <OptStatusBadge status={o.status} /> },
  { key: "area", header: "Area", width: 200, title: (o) => o.area, render: (o) => o.area || "-" },
  { key: "created", header: "Started", width: 100, nowrap: true, sortValue: (o) => o.created, render: (o) => formatDate(o.created) },
  { key: "finished", header: "Finished", width: 100, nowrap: true, sortValue: (o) => o.finished || "", render: (o) => (o.finished ? formatDate(o.finished) : "-") },
];

export default function Optimizations() {
  const navigate = useNavigate();
  const { items, readme, folder, status, error } = useOptimizations();
  const open = items.filter((o) => o.open);
  const done = items.filter((o) => !o.open);
  const count = (s) => items.filter((o) => o.status === s).length;
  const go = (o) => navigate(`/optimizations/${o.id}`);

  return (
    <>
      <PageHeader title="Optimizations" subtitle="Every change to the main pipeline: what is next to do and what is done"
        actions={folder ? <CopyText text={folder} label="REELIX/optimizations" maxWidth={260} /> : null} />
      {status === "error" && <EmptyState icon={Gauge} title="Could not read REELIX/optimizations" text={error} />}
      {status !== "error" && !items.length && (status === "ready"
        ? <EmptyState icon={Gauge} title="No optimizations yet" text="Add a folder REELIX/optimizations/<date>-<name>/ with a meta.json." />
        : <Skeleton height={240} radius="var(--radius-lg)" />)}
      {items.length > 0 && (
        <>
          <div className="analytics-tiles">
            <StatTile label="Next to do" value={count("next") + count("idea")} icon={CircleDashed} hint="planned or written down" />
            <StatTile label="Testing" value={count("testing")} icon={FlaskConical} hint="an experiment is running" />
            <StatTile label="Done" value={count("done")} icon={CheckCircle2} hint="in the pipeline" />
            <StatTile label="Rejected" value={count("rejected")} icon={XCircle} hint="tested, not kept" />
          </div>
          <Card title="Next to do" subtitle={`${open.length} open, the one being tested first`} padded={false}>
            <Table fixed columns={OPEN_COLUMNS} rows={open} rowKey={(o) => o.id} onRowClick={go} empty="Nothing open: everything is done." />
          </Card>
          <Card title="Done" subtitle={`${done.length} finished, kept or rejected`} padded={false}>
            <Table fixed columns={DONE_COLUMNS} rows={done} rowKey={(o) => o.id} onRowClick={go} empty="Nothing finished yet." />
          </Card>
        </>
      )}
      {readme && (
        <Card title="How this folder works" subtitle="REELIX/optimizations/README.md" collapsible defaultOpen={false}>
          <Markdown text={readme} />
        </Card>
      )}
    </>
  );
}
