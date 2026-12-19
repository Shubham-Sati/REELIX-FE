import { useDispatch, useSelector } from "react-redux";
import { RefreshCw } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui";
import ExperimentList from "@/components/library/ExperimentList";
import LibraryToolbar from "@/components/library/LibraryToolbar";
import { useExperiments } from "@/hooks/useLibrary";
import { useChannels } from "@/hooks/useChannels";
import { loadExperiments, selectVisibleExperiments } from "@/redux/librarySlice";
import "./pages.css";

/**
 * Experiments (sidebar, 19 Dec 2026, the user): every test of the pipeline. Each is marked with the channel it was for (meta.json
 * "channel" in its folder), or "All channels" when it is common, and can be filtered by that.
 */
export default function Experiments() {
  const dispatch = useDispatch();
  const experiments = useExperiments();
  const visible = useSelector(selectVisibleExperiments);
  const channels = useChannels();
  return (
    <>
      <PageHeader title="Experiments" subtitle="Tests of the pipeline, one folder each in REELIX/docs/experiments. Most are common to all channels; one made for a channel says which."
        actions={<Button icon={RefreshCw} onClick={() => dispatch(loadExperiments())}>Refresh</Button>} />
      <div className="lib-sticky"><LibraryToolbar full={false} experiments count={visible.length} noun="experiment" /></div>
      <ExperimentList experiments={visible} docs={experiments.docs} channels={channels.items} />
    </>
  );
}
