import { useSelector } from "react-redux";
import { Clapperboard, Clock, HardDrive, Images, Star } from "lucide-react";
import { StatTile } from "@/components/ui";
import { selectStats } from "@/redux/librarySlice";
import { formatBytes, formatDuration, formatScore, plural } from "@/utils/format";
import "./library.css";

/** Headline numbers for the whole library. The charts live on the Analytics page. */
export default function LibraryStats() {
  const stats = useSelector(selectStats);
  return (
    <section className="lib-stats" aria-label="Library totals">
      <div className="lib-stats__tiles">
        <StatTile icon={Clapperboard} label="Videos" value={stats.videos} hint={`${stats.finished} finished, ${stats.published} published`} />
        <StatTile icon={Star} label="Average score" value={formatScore(stats.averageScore != null ? Math.round(stats.averageScore * 10) / 10 : null)} hint="from the reviewer agent" />
        <StatTile icon={Clock} label="Total length" value={formatDuration(stats.seconds)} hint="of finished video" />
        <StatTile icon={Images} label="Pictures" value={stats.pictures} hint={`${plural(stats.clips, "AI clip")} animated`} />
        <StatTile icon={HardDrive} label="Final videos" value={formatBytes(stats.bytes)} hint="on disk" />
      </div>
    </section>
  );
}
