import { useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Film, FlaskConical, FolderX } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import OptStatusBadge from "@/components/library/OptStatusBadge";
import { Badge, Button, Card, CopyText, EmptyState, KeyValue, Markdown, Skeleton, Tabs } from "@/components/ui";
import { useOptimization } from "@/hooks/useLibrary";
import { formatDate } from "@/utils/format";
import "./pages.css";

// One optimization: where it stands (status, next step, the video its numbers come from, the experiments that test it),
// then its four files as tabs: Baseline, Plan, Tests, Conclusion. The tab is kept in the URL (?tab=).
export default function OptimizationDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: opt, status, error } = useOptimization(id);
  const back = <Button to="/optimizations" icon={ArrowLeft}>Optimizations</Button>;

  if (!opt) {
    return status === "error"
      ? <EmptyState icon={FolderX} title="Optimization not found" text={error} action={back} />
      : <Skeleton height={360} radius="var(--radius-lg)" />;
  }
  const tab = opt.parts.some((p) => p.id === params.get("tab")) ? params.get("tab") : opt.parts[0]?.id;
  const part = opt.parts.find((p) => p.id === tab);

  const facts = [
    ["Status", <OptStatusBadge key="s" status={opt.status} />],
    ["Area", opt.area || "-"],
    ["Next step", opt.next || "-"],
    ["Numbers from", opt.baselineVideo
      ? <Button key="v" size="sm" variant="ghost" icon={Film} to={`/library/${opt.baselineVideo}`}>{opt.baselineVideo}</Button>
      : "-"],
    ["Experiments", opt.experiments.length
      ? <span key="e" className="row">{opt.experiments.map((e) => e.found
        ? <Button key={e.id} size="sm" variant="ghost" icon={FlaskConical} to={`/experiments/${e.id}`}>{e.id}</Button>
        : <Badge key={e.id} tone="warning">{e.id} (folder not found)</Badge>)}</span>
      : "None yet"],
    ["Started", formatDate(opt.created)],
    ["Finished", opt.finished ? formatDate(opt.finished) : "-"],
  ];
  if (opt.files.length) facts.push(["Other files", opt.files.join(", ")]);

  return (
    <>
      <PageHeader title={opt.title} subtitle={`Started ${formatDate(opt.created)}${opt.area ? ` · ${opt.area}` : ""}`}
        badges={<OptStatusBadge status={opt.status} />}
        actions={<><CopyText text={opt.folder} label={`optimizations/${opt.id}`} maxWidth={300} />{back}</>} />
      <Card title="Where it stands" subtitle={opt.summary || undefined}>
        <KeyValue items={facts} />
      </Card>
      {opt.parts.length > 0 ? (
        <>
          <Tabs sticky tabs={opt.parts.map((p) => ({ id: p.id, label: p.label }))} value={tab} onChange={(t) => setParams({ tab: t })} label="Optimization files" />
          <Card title={part.label} subtitle={part.file}>
            <Markdown text={part.text} />
          </Card>
        </>
      ) : <EmptyState icon={FolderX} title="No files yet" text="1-baseline.md, 2-plan.md, 3-test.md and 4-conclusion.md are not written yet." />}
    </>
  );
}
