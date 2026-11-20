import { Clapperboard, FlaskConical, Home, ScrollText, Settings } from "lucide-react";

// Sidebar links. `match` decides which link is lit for the current URL.
export const NAV = [
  { to: "/", label: "Home", icon: Home, match: (p) => p === "/" },
  { to: "/library?tab=videos", label: "Videos", icon: Clapperboard, match: (p, tab) => p.startsWith("/library") && tab !== "stories" && tab !== "experiments" },
  { to: "/library?tab=stories", label: "Stories", icon: ScrollText, match: (p, tab) => p === "/library" && tab === "stories" },
  { to: "/library?tab=experiments", label: "Experiments", icon: FlaskConical, match: (p, tab) => (p === "/library" && tab === "experiments") || p.startsWith("/experiments") },
  { to: "/settings", label: "Settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];
