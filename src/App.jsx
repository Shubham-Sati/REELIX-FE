import { Route, Routes } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import Home from "@/pages/Home";
import Channel from "@/pages/Channel";
import Experiments from "@/pages/Experiments";
import OldLink from "@/pages/OldLink";
import VideoDetail from "@/pages/VideoDetail";
import ExperimentDetail from "@/pages/ExperimentDetail";
import Clips from "@/pages/Clips";
import Channels from "@/pages/Channels";
import Optimizations from "@/pages/Optimizations";
import OptimizationDetail from "@/pages/OptimizationDetail";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<AppShell />}>
        <Route path="/channels" element={<Channels />} />
        <Route path="/channels/:channelId" element={<Channel />} />
        <Route path="/channels/:channelId/videos/:id" element={<VideoDetail />} />
        <Route path="/experiments" element={<Experiments />} />
        <Route path="/experiments/:id" element={<ExperimentDetail />} />
        <Route path="/clips" element={<Clips />} />
        {/* addresses from before 19 Dec 2026: forwarded to the channel pages */}
        <Route path="/library" element={<OldLink />} />
        <Route path="/library/:id" element={<OldLink />} />
        <Route path="/analytics" element={<OldLink />} />
        <Route path="/optimizations" element={<Optimizations />} />
        <Route path="/optimizations/:id" element={<OptimizationDetail />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
