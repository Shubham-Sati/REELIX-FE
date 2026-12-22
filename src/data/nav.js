import { FlaskConical, Gauge, Home, Scissors, Settings, Tv } from "lucide-react";

// Sidebar links (19 Dec 2026, the user): Shorts, Videos, Ideas, Analytics and a channel's own clips are tabs of a channel's page
// (/channels/:id), not sidebar links. `match(pathname)` decides which link is lit.
export const NAV = [
  { to: "/", label: "Home", icon: Home, match: (p) => p === "/" },
  { to: "/channels", label: "Channels", icon: Tv, match: (p) => p.startsWith("/channels") },
  { to: "/clips", label: "Clips", icon: Scissors, match: (p) => p.startsWith("/clips") },
  { to: "/experiments", label: "Experiments", icon: FlaskConical, match: (p) => p.startsWith("/experiments") },
  { to: "/optimizations", label: "Optimizations", icon: Gauge, match: (p) => p.startsWith("/optimizations") },
  { to: "/settings", label: "Settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];

// The tabs of a channel's page, in order. The first one is shown when the URL names no tab (or an old one).
export const CHANNEL_TABS = ["shorts", "videos", "ideas", "analytics", "growth", "clips"];
export const TAB_NAMES = { shorts: "Shorts / Reels", videos: "Videos", ideas: "Ideas", analytics: "Analytics", growth: "Growth stats", clips: "Clips" };
/** Which channel tab a video lives in. */
export const tabOfFormat = (format) => (format === "video" ? "videos" : "shorts");
