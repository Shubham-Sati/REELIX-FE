import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import Home from "@/pages/Home";
import Library from "@/pages/Library";
import VideoDetail from "@/pages/VideoDetail";
import ExperimentDetail from "@/pages/ExperimentDetail";
import Analytics from "@/pages/Analytics";
import Clips from "@/pages/Clips";
import Optimizations from "@/pages/Optimizations";
import OptimizationDetail from "@/pages/OptimizationDetail";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route element={<AppShell />}>
        <Route path="/library" element={<Library />} />
        <Route path="/library/:id" element={<VideoDetail />} />
        <Route path="/experiments" element={<Navigate to="/library?tab=experiments" replace />} />
        <Route path="/experiments/:id" element={<ExperimentDetail />} />
        <Route path="/clips" element={<Clips />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/optimizations" element={<Optimizations />} />
        <Route path="/optimizations/:id" element={<OptimizationDetail />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
