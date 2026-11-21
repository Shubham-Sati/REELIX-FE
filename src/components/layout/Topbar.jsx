import { Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { IconButton, SearchInput } from "@/components/ui";
import ThemeToggle from "@/components/settings/ThemeToggle";
import RunPill from "@/components/create/RunPill";
import { selectFilters, setFilter } from "@/redux/librarySlice";

const NAMES = { library: "Library", experiments: "Experiments", analytics: "Analytics", settings: "Settings" };

function crumbs(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  return parts.map((part, i) => ({
    label: i === 0 ? NAMES[part] || part : decodeURIComponent(part),
    to: i === 0 && part === "experiments" ? "/library?tab=experiments" : `/${parts.slice(0, i + 1).join("/")}`,
  }));
}

/** Top bar: sidebar toggle, breadcrumb, search, theme switch. No onToggleSidebar = no toggle button (narrow windows). */
export default function Topbar({ collapsed = false, onToggleSidebar }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { query } = useSelector(selectFilters);
  const trail = crumbs(pathname);
  const onSearch = (value) => {
    dispatch(setFilter({ query: value }));
    if (pathname !== "/library") navigate("/library");
  };
  return (
    <header className="topbar">
      {onToggleSidebar && (
        <IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? "Open sidebar (Cmd/Ctrl + B)" : "Collapse sidebar (Cmd/Ctrl + B)"}
          aria-expanded={!collapsed} onClick={onToggleSidebar} />
      )}
      <nav className="topbar__crumbs" aria-label="Breadcrumb">
        {trail.map((c, i) => (
          <Fragment key={c.to}>
            {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
            {i === trail.length - 1 ? <span className="topbar__here">{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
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
