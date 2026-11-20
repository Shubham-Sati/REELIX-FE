import { useState } from "react";
import { Link } from "react-router-dom";
import { Film } from "lucide-react";
import { Badge, LoopVideo, ScoreBadge } from "@/components/ui";
import { lookName } from "@/data/looks";
import { formatDate, formatDuration } from "@/utils/format";
import "./library.css";

/** One video in the grid. The video plays, muted, while the mouse is on the card. */
export default function VideoCard({ video }) {
  const [hover, setHover] = useState(false);
  return (
    <Link to={`/library/${video.id}`} className="video-card" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <div className="video-card__media" style={{ aspectRatio: video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16" }}>
        {video.poster ? <img src={video.poster} alt="" loading="lazy" decoding="async" /> : <span className="video-card__blank"><Film size={22} aria-hidden="true" /></span>}
        {hover && video.video && <LoopVideo src={video.video} className="video-card__video" />}
        <span className="video-card__shade" />
        <Badge className="video-card__look">{lookName(video.look)}</Badge>
        <span className="video-card__time num">{video.status === "finished" ? formatDuration(video.durationSec) : "in progress"}</span>
      </div>
      <div className="video-card__body">
        <h3 title={video.title}>{video.title}</h3>
        <div className="row">
          <span className="muted">{formatDate(video.date)}</span>
          <span className="grow" />
          <ScoreBadge score={video.score} />
        </div>
      </div>
    </Link>
  );
}
