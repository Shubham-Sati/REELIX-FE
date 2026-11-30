import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { Clapperboard, FlaskConical, FolderX, Lightbulb, RefreshCw, Smartphone } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button, EmptyState, Pagination, Skeleton, Tabs } from "@/components/ui";
import LibraryStats from "@/components/library/LibraryStats";
import LibraryToolbar from "@/components/library/LibraryToolbar";
import VideoCard from "@/components/library/VideoCard";
import VideoTable from "@/components/library/VideoTable";
import ExperimentList from "@/components/library/ExperimentList";
import IdeaList from "@/components/library/IdeaList";
import CreateButton from "@/components/create/CreateButton";
import { LIBRARY_TABS, tabOfFormat } from "@/data/nav";
import { openCreate } from "@/redux/studioSlice";
import { useExperiments, useIdeas, useVideos } from "@/hooks/useLibrary";
import { loadExperiments, loadIdeas, loadVideos, selectFilters, selectPageSize, selectView, selectVisibleExperiments, selectVisibleIdeas, selectVisibleVideos, setPageSize } from "@/redux/librarySlice";
import "./pages.css";

// Shorts and long Videos each have their own tab: they are different products (9:16 for Shorts / Reels, 16:9 for YouTube).
const FORMATS = {
  shorts: { format: "short", noun: "short", pageSizes: [14, 28, 56], icon: Smartphone, empty: "No Shorts yet", hint: "A Short is 9:16 and 30 to 120 seconds long." },
  videos: { format: "video", noun: "video", pageSizes: [8, 16, 32], icon: Clapperboard, empty: "No long videos yet", hint: "A video is 16:9 and about 2.5 to 12 minutes long." },
};

export default function Library() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const tab = LIBRARY_TABS.includes(params.get("tab")) ? params.get("tab") : LIBRARY_TABS[0];
  const videos = useVideos();
  const experiments = useExperiments();
  const ideas = useIdeas();
  const visibleIdeas = useSelector(selectVisibleIdeas);
  const visible = useSelector(selectVisibleVideos);
  const visibleExperiments = useSelector(selectVisibleExperiments);
  const view = useSelector(selectView);
  const loading = videos.status === "loading" && !videos.items.length;
  const inTab = (list, id) => list.filter((v) => tabOfFormat(v.format) === id);

  const tabs = [
    { id: "shorts", label: "Shorts / Reels", icon: Smartphone, count: inTab(videos.items, "shorts").length },
    { id: "videos", label: "Videos", icon: Clapperboard, count: inTab(videos.items, "videos").length },
    { id: "ideas", label: "Ideas", icon: Lightbulb, count: ideas.items.filter((d) => d.status !== "made").length },
    { id: "experiments", label: "Experiments", icon: FlaskConical, count: experiments.items.length },
  ];
  const refresh = () => { dispatch(loadVideos()); dispatch(loadExperiments()); dispatch(loadIdeas()); };

  // /library?create=short (or video) opens the Create dialog on that format's tab: used by the buttons on the Home page
  const create = params.get("create");
  useEffect(() => {
    if (!create) return;
    const format = create === "video" ? "video" : "short";
    dispatch(openCreate(format));
    setParams({ tab: tabOfFormat(format) }, { replace: true });
  }, [create, dispatch, setParams]);

  const section = FORMATS[tab]; // set on the Shorts and Videos tabs
  const list = section ? inTab(visible, tab) : [];
  const total = section ? inTab(videos.items, tab).length : 0;

  // pages (Shorts and Videos tabs, grid and table alike). The page number lives in the URL (?page=2), so a reload keeps it.
  const pageSize = useSelector(selectPageSize(tab)); // each tab keeps its own: Shorts 14, Videos 8 by default
  const filters = useSelector(selectFilters);
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(Math.max(1, Number(params.get("page")) || 1), pageCount);
  const shown = list.slice((page - 1) * pageSize, page * pageSize);
  const goToPage = (p) => { setParams(p > 1 ? { tab, page: String(p) } : { tab }); window.scrollTo({ top: 0 }); };
  // a new search or filter starts again on page 1
  const filterKey = JSON.stringify(filters);
  const lastFilters = useRef(filterKey);
  useEffect(() => {
    if (lastFilters.current === filterKey) return;
    lastFilters.current = filterKey;
    if (params.get("page")) setParams({ tab }, { replace: true });
  }, [filterKey, params, setParams, tab]);
  // the search and filters of the tab on screen stay at the top with the tab bar; the page buttons and "Per page" sit left of the count
  const toolbar = section ? <LibraryToolbar count={list.length} noun={section.noun} pager={<Pagination inline range={false} page={page} pageSize={pageSize} pageSizes={section.pageSizes} total={list.length} onPage={goToPage} onPageSize={(n) => { dispatch(setPageSize({ tab, size: n })); goToPage(1); }} />} />
    : tab === "ideas" ? <LibraryToolbar full={false} noun="idea" />
    : <LibraryToolbar full={false} experiments count={visibleExperiments.length} noun="experiment" />;

  return (
    <>
      <PageHeader title="Library" subtitle="Everything REELIX has made on this Mac. It is read live from the videos folder, so a new video shows up after Refresh."
        actions={<><Button icon={RefreshCw} onClick={refresh}>Refresh</Button><CreateButton format={section?.format || "short"} /></>} />

      {videos.status === "error" ? (
        <EmptyState icon={FolderX} title="Cannot read the REELIX folder" text={`${videos.error}. Start the app with REELIX_ROOT=/path/to/REELIX npm run dev if the folder is not next to FE-Reelix.`}
          action={<Button variant="primary" icon={RefreshCw} onClick={refresh}>Try again</Button>} />
      ) : (
        <>
          <LibraryStats />
          <div className="lib-sticky">
            <Tabs tabs={tabs} value={tab} onChange={(id) => setParams({ tab: id })} label="Library sections" />
            {toolbar}
          </div>

          {section && (
            <>
              {loading && <div className="video-grid">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height={300} radius="var(--radius-lg)" />)}</div>}
              {!loading && !total && <EmptyState icon={section.icon} title={section.empty} text={section.hint} action={<CreateButton format={section.format} />} />}
              {!loading && total > 0 && !list.length && <EmptyState icon={section.icon} title={`No ${section.noun} matches`} text="Change the search or the filters, or press Reset." />}
              {!loading && list.length > 0 && (view === "grid"
                ? <div className={tab === "videos" ? "video-grid video-grid--wide" : "video-grid"}>{shown.map((v) => <VideoCard key={v.id} video={v} />)}</div>
                : <VideoTable videos={shown} />)}
              {/* bottom: only which items are on screen. The page buttons and "Per page" are in the top row. */}
              {!loading && list.length > pageSize && <Pagination buttons={false} page={page} pageSize={pageSize} total={list.length} noun={`${section.noun}s`} onPage={goToPage} />}
            </>
          )}

          {tab === "ideas" && <IdeaList ideas={visibleIdeas} total={ideas.items.length} />}

          {tab === "experiments" && <ExperimentList experiments={visibleExperiments} docs={experiments.docs} />}
        </>
      )}
    </>
  );
}
