import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Clapperboard, FlaskConical, FolderX, RefreshCw, ScrollText } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button, EmptyState, Skeleton, Tabs } from "@/components/ui";
import LibraryStats from "@/components/library/LibraryStats";
import LibraryToolbar from "@/components/library/LibraryToolbar";
import VideoCard from "@/components/library/VideoCard";
import VideoTable from "@/components/library/VideoTable";
import StoryCard from "@/components/library/StoryCard";
import ExperimentList from "@/components/library/ExperimentList";
import { useExperiments, useVideos } from "@/hooks/useLibrary";
import { loadExperiments, loadVideos, selectView, selectVisibleExperiments, selectVisibleVideos } from "@/redux/librarySlice";
import "./pages.css";

const TAB_IDS = ["videos", "stories", "experiments"];

export default function Library() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const tab = TAB_IDS.includes(params.get("tab")) ? params.get("tab") : "videos";
  const videos = useVideos();
  const experiments = useExperiments();
  const visible = useSelector(selectVisibleVideos);
  const visibleExperiments = useSelector(selectVisibleExperiments);
  const view = useSelector(selectView);
  const loading = videos.status === "loading" && !videos.items.length;

  const tabs = [
    { id: "videos", label: "Videos", icon: Clapperboard, count: videos.items.length },
    { id: "stories", label: "Stories", icon: ScrollText, count: videos.items.filter((v) => v.story.lines.length).length },
    { id: "experiments", label: "Experiments", icon: FlaskConical, count: experiments.items.length },
  ];
  const refresh = () => { dispatch(loadVideos()); dispatch(loadExperiments()); };

  return (
    <>
      <PageHeader title="Library" subtitle="Everything REELIX has made on this Mac. It is read live from the videos folder, so a new video shows up after Refresh."
        actions={<Button icon={RefreshCw} onClick={refresh}>Refresh</Button>} />

      {videos.status === "error" ? (
        <EmptyState icon={FolderX} title="Cannot read the REELIX folder" text={`${videos.error}. Start the app with REELIX_ROOT=/path/to/REELIX npm run dev if the folder is not next to FE-Reelix.`}
          action={<Button variant="primary" icon={RefreshCw} onClick={refresh}>Try again</Button>} />
      ) : (
        <>
          <LibraryStats />
          <Tabs tabs={tabs} value={tab} onChange={(id) => setParams({ tab: id })} label="Library sections" />

          {tab === "videos" && (
            <>
              <LibraryToolbar count={visible.length} />
              {loading && <div className="video-grid">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height={300} radius="var(--radius-lg)" />)}</div>}
              {!loading && !visible.length && <EmptyState icon={Clapperboard} title="No video matches" text="Change the search or the filters, or press Reset." />}
              {!loading && visible.length > 0 && (view === "grid"
                ? <div className="video-grid">{visible.map((v) => <VideoCard key={v.id} video={v} />)}</div>
                : <VideoTable videos={visible} />)}
            </>
          )}

          {tab === "stories" && (
            <>
              <LibraryToolbar count={visible.length} noun="story" nouns="stories" />
              {!visible.length && !loading && <EmptyState icon={ScrollText} title="No story matches" text="Change the search or the filters, or press Reset." />}
              <div className="stack">{visible.map((v) => <StoryCard key={v.id} video={v} />)}</div>
            </>
          )}

          {tab === "experiments" && (
            <>
              <LibraryToolbar full={false} count={visibleExperiments.length} noun="experiment" />
              <ExperimentList experiments={visibleExperiments} docs={experiments.docs} />
            </>
          )}
        </>
      )}
    </>
  );
}
