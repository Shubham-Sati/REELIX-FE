import { BarChart3, Clapperboard, FlaskConical, Gauge, Home, Lightbulb, Scissors, Settings, Smartphone } from "lucide-react";

// Sidebar links. `match(pathname, section)` decides which link is lit. `section` is the Library tab on screen, or, on a
// video's own page, the tab that video belongs to (shorts or videos): the Sidebar works it out.
export const NAV = [
  { to: "/", label: "Home", icon: Home, match: (p) => p === "/" },
  { to: "/library?tab=shorts", label: "Shorts / Reels", icon: Smartphone, match: (p, section) => p.startsWith("/library") && section === "shorts" },
  { to: "/library?tab=videos", label: "Videos", icon: Clapperboard, match: (p, section) => p.startsWith("/library") && section === "videos" },
  { to: "/clips", label: "Clips", icon: Scissors, match: (p) => p.startsWith("/clips") },
  { to: "/library?tab=ideas", label: "Ideas", icon: Lightbulb, match: (p, section) => p === "/library" && section === "ideas" },
  { to: "/library?tab=experiments", label: "Experiments", icon: FlaskConical, match: (p, section) => (p === "/library" && section === "experiments") || p.startsWith("/experiments") },
  { to: "/analytics", label: "Analytics", icon: BarChart3, match: (p) => p.startsWith("/analytics") },
  { to: "/optimizations", label: "Optimizations", icon: Gauge, match: (p) => p.startsWith("/optimizations") },
  { to: "/settings", label: "Settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];

// The Library tabs, in order. The first one is shown when the URL names no tab (or an old one).
export const LIBRARY_TABS = ["shorts", "videos", "ideas", "experiments"];
/** Which Library tab a video lives in. */
export const tabOfFormat = (format) => (format === "video" ? "videos" : "shorts");
