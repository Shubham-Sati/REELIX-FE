import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import useLocalStorage from "@/hooks/useLocalStorage";
import useMediaQuery from "@/hooks/useMediaQuery";
import { useRunPolling } from "@/hooks/useStudio";
import StudioDialogs from "@/components/create/StudioDialogs";
import cn from "@/utils/cn";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import "./layout.css";

/**
 * The frame around every page except the landing page: sidebar, top bar, then the page.
 * The sidebar can be collapsed to icons (button in the top bar, or Cmd/Ctrl + B). The choice is remembered.
 * On a narrow window it is always collapsed.
 */
export default function AppShell() {
  const [saved, setSaved] = useLocalStorage("fe-reelix.sidebar-collapsed", false);
  const narrow = useMediaQuery("(max-width: 860px)");
  const collapsed = narrow || saved;
  useRunPolling(); // keeps "is a video being made?" fresh on every page

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSaved((c) => !c);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setSaved]);

  return (
    <div className={cn("shell", collapsed && "is-collapsed")}>
      <Sidebar collapsed={collapsed} />
      <div className="shell__main">
        <Topbar collapsed={collapsed} onToggleSidebar={narrow ? undefined : () => setSaved((c) => !c)} />
        <main className="shell__content">
          <Outlet />
        </main>
      </div>
      <StudioDialogs />
    </div>
  );
}
