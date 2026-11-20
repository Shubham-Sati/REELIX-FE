import { ArrowRight } from "lucide-react";
import { Badge, Button, Card, MediaGrid, ScoreBadge } from "@/components/ui";
import { lookName } from "@/data/looks";
import { formatDate } from "@/utils/format";
import "./library.css";

/** The story of one video: the hook, every script line, and the storyboard pictures in order. */
export default function StoryCard({ video }) {
  const { hook, lines, shots } = video.story;
  const pictures = shots.filter((s) => s.image).map((s) => ({ url: s.image, name: s.name, caption: `${s.name}${s.label ? ` · ${s.label}` : ""} · ${s.text}`.slice(0, 220) }));
  return (
    <Card title={video.title} subtitle={`${formatDate(video.date)} · ${lines.length} lines · ${shots.length} shots`}
      actions={<><Badge tone="primary">{lookName(video.look)}</Badge><ScoreBadge score={video.score} /><Button size="sm" to={`/library/${video.id}`} iconRight={ArrowRight}>All steps</Button></>}>
      <div className="story">
        <div className="story__script">
          {hook && <p className="story__hook">{hook}</p>}
          <ol className="story__lines">
            {lines.map((l, i) => (
              <li key={i}>
                {l.speaker && <span className="story__speaker">{l.speaker}</span>}
                {l.text}
              </li>
            ))}
          </ol>
        </div>
        <div className="story__board">
          {pictures.length ? <MediaGrid items={pictures} min={62} showNames={false} ratio={video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16"} /> : <p className="muted">No storyboard pictures in the folder yet.</p>}
        </div>
      </div>
    </Card>
  );
}
