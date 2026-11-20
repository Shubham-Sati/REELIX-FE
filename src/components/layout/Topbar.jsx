import { Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronRight, Settings } from "lucide-react";
import { IconButton, SearchInput } from "@/components/ui";
import ThemeToggle from "@/components/settings/ThemeToggle";
import { selectFilters, setFilter } from "@/redux/librarySlice";

const NAMES = { library: "Library", experiments: "Experiments", settings: "Settings" };

function crumbs(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  return parts.map((part, i) => ({
    label: i === 0 ? NAMES[part] || part : decodeURIComponent(part),
    to: i === 0 && part === "experiments" ? "/library?tab=experiments" : `/${parts.slice(0, i + 1).join("/")}`,
  }));
}

export default function Topbar() {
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
      <nav className="topbar__crumbs" aria-label="Breadcrumb">
        {trail.map((c, i) => (
          <Fragment key={c.to}>
            {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
            {i === trail.length - 1 ? <span className="topbar__here">{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
          </Fragment>
        ))}
      </nav>
      <span className="grow" />
      <SearchInput value={query} onChange={onSearch} placeholder="Search videos" />
      <ThemeToggle />
      <IconButton icon={Settings} label="Settings" to="/settings" />
    </header>
  );
}
