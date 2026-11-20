import PageHeader from "@/components/layout/PageHeader";
import { Badge, Card, CopyText, KeyValue } from "@/components/ui";
import ThemeSettings from "@/components/settings/ThemeSettings";
import useHealth from "@/hooks/useHealth";
import "./pages.css";

export default function Settings() {
  const health = useHealth();
  return (
    <>
      <PageHeader title="Settings" subtitle="Look and feel, and where the videos are read from." />
      <Card title="Theme" subtitle="Saved in this browser. Changes show at once.">
        <ThemeSettings />
      </Card>
      <Card title="Source" subtitle="FE-Reelix only reads these folders. It never changes them.">
        <KeyValue items={[
          ["Status", health.status === "ok" ? <Badge tone="success">Connected</Badge> : health.status === "missing" ? <Badge tone="danger">Folder not found</Badge> : <Badge>Checking</Badge>],
          ["REELIX folder", health.root ? <CopyText text={health.root} /> : "-"],
          ["Videos", health.root ? <CopyText text={`${health.root}/videos`} /> : "-"],
          ["Experiments", health.root ? <CopyText text={`${health.root}/docs/experiments`} /> : "-"],
          ["Use another folder", <CopyText key="cmd" text="REELIX_ROOT=/path/to/REELIX npm run dev" />],
        ]} />
      </Card>
    </>
  );
}
