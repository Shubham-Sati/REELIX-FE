import { Fragment } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { IconButton, SearchInput } from "@/components/ui";
import ThemeToggle from "@/components/settings/ThemeToggle";
import RunPill from "@/components/create/RunPill";
import ChannelSwitcher from "@/components/channels/ChannelSwitcher";
import { useChannels } from "@/hooks/useChannels";
import { selectFilters, setFilter } from "@/redux/librarySlice";
import { CHANNEL_TABS, TAB_NAMES, tabOfFormat } from "@/data/nav";
import { channelPath } from "@/services/channelService";

const NAMES = { experiments: "Experiments", settings: "Settings", channels: "Channels", clips: "Clips", optimizations: "Optimizations" };

/**
 * The breadcrumb after the channel switcher. A channel's page: its tab. A video's page: its tab (a link back) and its title.
 * Other pages: their name, then the item (an experiment, an optimization).
 */
function crumbs(parts, tab, video) {
  if (parts[0] === "channels" && parts[1]) {
    if (parts[2] === "videos") {
      const back = tabOfFormat(video?.format);
      return [{ label: TAB_NAMES[back], to: channelPath(parts[1], back) }, { label: video?.title || decodeURIComponent(parts[3] || ""), to: "" }];
    }
    return [{ label: TAB_NAMES[tab], to: "" }];
  }
  return parts.map((part, i) => ({ label: i === 0 ? NAMES[part] || part : decodeURIComponent(part), to: `/${parts.slice(0, i + 1).join("/")}` }));
}

/** Top bar: sidebar toggle, the open channel (switcher) + breadcrumb, search, theme switch. No onToggleSidebar = no toggle button (narrow windows). */
export default function Topbar({ collapsed = false, onToggleSidebar }) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { query } = useSelector(selectFilters);
  const channels = useChannels();
  const parts = pathname.split("/").filter(Boolean);
  const onChannelPage = parts[0] === "channels" && parts.length === 2;
  const videoId = parts[0] === "channels" && parts[2] === "videos" ? decodeURIComponent(parts[3] || "") : "";
  const video = useSelector((s) => (videoId ? s.library.videoById[videoId]?.data || s.library.videos.items.find((v) => v.id === videoId) : null));
  const tab = CHANNEL_TABS.includes(params.get("tab")) ? params.get("tab") : CHANNEL_TABS[0];
  const trail = crumbs(parts, tab, video);
  // another channel: its page, on the same tab when a channel's page (or a video's, its format's tab) is open
  const pick = (id) => navigate(channelPath(id, onChannelPage ? tab : videoId ? tabOfFormat(video?.format) : "shorts"));
  // a search lists videos: from anywhere else it opens the open channel's Shorts (or stays on its Videos tab)
  const onSearch = (value) => {
    dispatch(setFilter({ query: value }));
    if (!(onChannelPage && ["shorts", "videos"].includes(tab))) navigate(channelPath(channels.current, "shorts"));
  };
  return (
    <header className="topbar">
      {onToggleSidebar && (
        <IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? "Open sidebar (Cmd/Ctrl + B)" : "Collapse sidebar (Cmd/Ctrl + B)"}
          aria-expanded={!collapsed} onClick={onToggleSidebar} />
      )}
      <nav className="topbar__crumbs" aria-label="Breadcrumb">
        <ChannelSwitcher channels={channels.items} current={channels.current} onPick={pick}
          onNew={() => navigate("/channels?new=1")} onManage={() => navigate("/channels")} />
        {trail.map((c, i) => (
          <Fragment key={`${i}-${c.label}`}>
            {(i > 0 || channels.items.length > 0) && <ChevronRight size={12} aria-hidden="true" />}
            {i === trail.length - 1 || !c.to ? <span className="topbar__here">{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
          </Fragment>
        ))}
      </nav>
      <span className="grow" />
      <RunPill />
      <SearchInput value={query} onChange={onSearch} placeholder="Search videos" />
      <ThemeToggle />
      <IconButton icon={Settings} label="Settings" to="/settings" />
    </header>
  );
}
