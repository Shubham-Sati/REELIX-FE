import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useSearchParams } from "react-router-dom";
import { BarChart3, Clapperboard, FolderX, Lightbulb, Pencil, RefreshCw, Scissors, Smartphone, TrendingUp, Tv } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Avatar, Button, Card, EmptyState, Markdown, Pagination, Skeleton, Tabs } from "@/components/ui";
import LibraryStats from "@/components/library/LibraryStats";
import LibraryToolbar from "@/components/library/LibraryToolbar";
import VideoCard from "@/components/library/VideoCard";
import VideoTable from "@/components/library/VideoTable";
import IdeaList from "@/components/library/IdeaList";
import AnalyticsView from "@/components/library/AnalyticsView";
import ClipsView from "@/components/extras/ClipsView";
import CreateButton from "@/components/create/CreateButton";
import { CHANNEL_TABS, TAB_NAMES, tabOfFormat } from "@/data/nav";
import { openCreate } from "@/redux/studioSlice";
import { useAnalytics, useIdeas, useVideos } from "@/hooks/useLibrary";
import { useChannelFromUrl, useChannels } from "@/hooks/useChannels";
import { useClips } from "@/hooks/useExtras";
import { loadAnalytics, loadIdeas, loadVideos, selectFilters, selectPageSize, selectView, selectVisibleIdeas, selectVisibleVideos, setPageSize } from "@/redux/librarySlice";
import { loadClips } from "@/redux/extrasSlice";
import "@/components/channels/channels.css";
import "./pages.css";

// Shorts and long Videos each have their own tab: they are different products (9:16 for Shorts / Reels, 16:9 for YouTube).
const FORMATS = {
  shorts: { format: "short", noun: "short", pageSizes: [14, 28, 56], icon: Smartphone, empty: "No Shorts yet", hint: "A Short is 9:16 and 30 to 120 seconds long." },
  videos: { format: "video", noun: "video", pageSizes: [14, 28, 56], icon: Clapperboard, empty: "No long videos yet", hint: "A video is 16:9 and about 2.5 to 12 minutes long." },
};

/**
 * One channel's page (/channels/:channelId, 19 Dec 2026, the user): its Shorts / Reels, Videos, Ideas, Analytics and Clips as tabs
 * (?tab=). Opening it makes it the open channel, so every list and the Create dialog are about it. Was the Library page.
 */
export default function Channel() {
  const dispatch = useDispatch();
  const { channelId } = useParams();
  useChannelFromUrl(channelId);
  const channels = useChannels();
  const channel = channels.items.find((c) => c.id === channelId);
  const [params, setParams] = useSearchParams();
  const tab = CHANNEL_TABS.includes(params.get("tab")) ? params.get("tab") : CHANNEL_TABS[0];
  const videos = useVideos();
  const ideas = useIdeas();
  useAnalytics();
  const clips = useClips({ all: true });
  const visibleIdeas = useSelector(selectVisibleIdeas);
  const visible = useSelector(selectVisibleVideos);
  const view = useSelector(selectView);
  const loading = videos.status === "loading" && !videos.items.length;
  const inTab = (list, id) => list.filter((v) => tabOfFormat(v.format) === id);

  const ownClips = clips.items.filter((s) => s.source?.type === "local" && s.channelId === channelId).reduce((n, s) => n + s.clips.length, 0);
  const tabs = [
    { id: "shorts", label: TAB_NAMES.shorts, icon: Smartphone, count: inTab(videos.items, "shorts").length },
    { id: "videos", label: TAB_NAMES.videos, icon: Clapperboard, count: inTab(videos.items, "videos").length },
    { id: "ideas", label: TAB_NAMES.ideas, icon: Lightbulb, count: ideas.items.filter((d) => d.status !== "made").length },
    { id: "analytics", label: TAB_NAMES.analytics, icon: BarChart3 },
    { id: "growth", label: TAB_NAMES.growth, icon: TrendingUp },
    { id: "clips", label: TAB_NAMES.clips, icon: Scissors, count: ownClips },
  ];
  const refresh = () => { dispatch(loadVideos()); dispatch(loadIdeas()); dispatch(loadAnalytics()); dispatch(loadClips()); };

  // ?create=short (or video) opens the Create dialog on that format's tab: the Home page buttons come here through /library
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
  const pageSize = useSelector(selectPageSize(tab)); // each tab keeps its own: 28 by default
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
    : null;

  if (channels.status === "ready" && !channel) {
    return <EmptyState icon={Tv} title="No such channel" text={`There is no channel "${channelId}". It may have been deleted.`} action={<Button variant="primary" to="/channels">All channels</Button>} />;
  }

  return (
    <>
      <PageHeader title={<span className="channel-page__title"><Avatar src={channel?.logo} name={channel?.name || channelId} size="md" />{channel?.name || ""}</span>}
        subtitle={channel?.niche || "Everything this channel has made. It is read live from the videos folder, so a new video shows up after Refresh."}
        actions={<><Button icon={RefreshCw} onClick={refresh}>Refresh</Button><Button icon={Pencil} to={`/channels?edit=${encodeURIComponent(channelId)}`}>Edit channel</Button><CreateButton format={section?.format || "short"} /></>} />

      {videos.status === "error" ? (
        <EmptyState icon={FolderX} title="Cannot read the REELIX folder" text={`${videos.error}. Start the app with REELIX_ROOT=/path/to/REELIX npm run dev if the folder is not next to FE-Reelix.`}
          action={<Button variant="primary" icon={RefreshCw} onClick={refresh}>Try again</Button>} />
      ) : (
        <>
          {tab !== "analytics" && tab !== "growth" && <LibraryStats />}   {/* the Analytics tab has its own tiles */}
          <div className="lib-sticky">
            <Tabs tabs={tabs} value={tab} onChange={(id) => setParams({ tab: id })} label="Channel sections" />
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

          {tab === "analytics" && <AnalyticsView />}

          {/* the channel's growth stats (REELIX/channels/<id>/stats.md): a dated YouTube Studio analysis, newest on top */}
          {tab === "growth" && (channel?.stats
            ? <Card><Markdown text={channel.stats} /></Card>
            : <EmptyState icon={TrendingUp} title="No growth stats yet" text={`Ask Claude to read this channel's YouTube Studio numbers. They are kept in REELIX/channels/${channelId}/stats.md, a new dated part each week.`} />)}

          {tab === "clips" && <ClipsView source="local" channelId={channelId}
            empty={<EmptyState icon={Scissors} title="No clips yet" text="Open one of this channel's videos (16:9) and press Cut clips." />} />}
        </>
      )}
    </>
  );
}
