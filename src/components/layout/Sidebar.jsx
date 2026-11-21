import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Badge } from "@/components/ui";
import { LIBRARY_TABS, NAV, tabOfFormat } from "@/data/nav";
import useHealth from "@/hooks/useHealth";
import cn from "@/utils/cn";
import Logo from "./Logo";

/** Main navigation. `collapsed` shows icons only (labels become tooltips). */
export default function Sidebar({ collapsed = false }) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  // which Library section is on screen: the tab in the URL, or for a video's own page the tab that video lives in
  const videoId = pathname.startsWith("/library/") ? decodeURIComponent(pathname.split("/")[2] || "") : "";
  const format = useSelector((state) => (videoId ? state.library.videoById[videoId]?.data?.format || state.library.videos.items.find((v) => v.id === videoId)?.format : null));
  const tab = videoId ? tabOfFormat(format) : LIBRARY_TABS.includes(params.get("tab")) ? params.get("tab") : LIBRARY_TABS[0];
  const health = useHealth();
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <div className="sidebar__brand"><Logo compact={collapsed} /></div>
      <nav className="sidebar__nav" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname, tab);
          return (
            <Link key={to} to={to} className={cn("sidebar__link", active && "is-active")} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} aria-label={label}>
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="sidebar__foot">
        <span className="sidebar__foot-label">REELIX folder</span>
        {health.status === "ok" && <Badge tone="success" title={health.root}>Connected</Badge>}
        {health.status === "missing" && <Badge tone="danger" title="Set REELIX_ROOT and restart npm run dev">Not found</Badge>}
        {health.status === "loading" && <Badge>Checking</Badge>}
      </div>
    </aside>
  );
}
