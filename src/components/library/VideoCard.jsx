import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { CheckCircle2, Film } from "lucide-react";
import { Badge, LoopVideo, ScoreBadge, Spinner } from "@/components/ui";
import { runLabel } from "@/data/runStates";
import { selectRun } from "@/redux/studioSlice";
import { lookName } from "@/data/looks";
import { formatDate, formatDuration } from "@/utils/format";
import DeleteVideoButton from "./DeleteVideoButton";
import "./library.css";
import { videoPath } from "@/services/channelService";

/** One video in the grid. The video plays, muted, while the mouse is on the card. The video being made shows its progress instead. */
export default function VideoCard({ video }) {
  const [hover, setHover] = useState(false);
  const run = useSelector(selectRun);
  const making = run.state === "running" && run.id === video.id;
  return (
    <Link to={videoPath(video)} className="video-card" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <div className="video-card__media" style={{ aspectRatio: video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16" }}>
        {video.poster ? <img src={video.poster} alt="" loading="lazy" decoding="async" /> : <span className="video-card__blank"><Film size={22} aria-hidden="true" /></span>}
        {hover && video.video && <LoopVideo src={video.video} className="video-card__video" />}
        <span className="video-card__shade" />
        {making && <span className="video-card__making">{!run.waiting && <Spinner size={18} />}<span>{runLabel(run)}</span>{run.left && <span className="num">about {run.left} of work left</span>}</span>}
        <Badge className="video-card__look">{lookName(video.look)}</Badge>
        <DeleteVideoButton video={video} className="video-card__delete" />
        {video.publish?.published && <Badge tone="success" icon={CheckCircle2} className="video-card__published" title={`Published ${formatDate((video.publish.at || "").slice(0, 10))}`}>Published</Badge>}
        {!making && <span className="video-card__time num">{video.status === "finished" ? formatDuration(video.durationSec) : "in progress"}</span>}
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
