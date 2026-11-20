import { useSelector } from "react-redux";
import { Clapperboard, Clock, HardDrive, Images, Star } from "lucide-react";
import { BarList, Card, Collapsible, StatTile } from "@/components/ui";
import { selectStats, selectVideos } from "@/redux/librarySlice";
import { lookRows, scoreRows } from "@/services/libraryService";
import { formatBytes, formatDuration, formatScore, plural } from "@/utils/format";
import "./library.css";

/** Headline numbers for the whole library plus two small charts. */
export default function LibraryStats() {
  const stats = useSelector(selectStats);
  const { items } = useSelector(selectVideos);
  return (
    <section className="lib-stats" aria-label="Library totals">
      <div className="lib-stats__tiles">
        <StatTile icon={Clapperboard} label="Videos" value={stats.videos} hint={`${stats.finished} finished`} />
        <StatTile icon={Star} label="Average score" value={formatScore(stats.averageScore != null ? Math.round(stats.averageScore * 10) / 10 : null)} hint="from the reviewer agent" />
        <StatTile icon={Clock} label="Total length" value={formatDuration(stats.seconds)} hint="of finished video" />
        <StatTile icon={Images} label="Pictures" value={stats.pictures} hint={`${plural(stats.clips, "AI clip")} animated`} />
        <StatTile icon={HardDrive} label="Final videos" value={formatBytes(stats.bytes)} hint="on disk" />
      </div>
      <Collapsible title="Charts" meta="videos by look, review scores">
        <div className="lib-stats__charts">
          <Card title="Videos by look" subtitle="How many videos use each look">
            <BarList rows={lookRows(items)} format={(v) => String(v)} />
          </Card>
          <Card title="Review score" subtitle="Best videos first, out of 10">
            <BarList rows={scoreRows(items, 6)} max={10} format={formatScore} />
          </Card>
        </div>
      </Collapsible>
    </section>
  );
}
