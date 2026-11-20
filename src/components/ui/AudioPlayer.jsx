import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import IconButton from "./IconButton";
import { formatClock } from "@/utils/format";
import "./AudioPlayer.css";

let current = null; // only one sound plays at a time, across the whole app

/** One sound: play / pause, a bar you can click to jump, the time, and an optional caption (for example the spoken line). */
export default function AudioPlayer({ src, name, caption }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const audio = ref.current;
    if (!audio.paused) return audio.pause();
    if (current && current !== audio) current.pause();
    current = audio;
    return audio.play().catch(() => {});
  };
  const seek = (e) => {
    if (!duration) return;
    const box = e.currentTarget.getBoundingClientRect();
    ref.current.currentTime = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * duration;
  };

  return (
    <div className="ui-audio">
      <IconButton icon={playing ? Pause : Play} label={playing ? `Pause ${name}` : `Play ${name}`} variant="secondary" onClick={toggle} />
      <div className="ui-audio__body">
        <div className="ui-audio__top">
          <span className="ui-audio__name mono">{name}</span>
          <span className="ui-audio__time num">{formatClock(time)} / {duration ? formatClock(duration) : "-:--"}</span>
        </div>
        <div className="ui-audio__bar" onClick={seek} role="progressbar" aria-label={`Progress of ${name}`} aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(time)}>
          <span style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
        </div>
        {caption && <p className="ui-audio__caption">{caption}</p>}
      </div>
      <audio ref={ref} src={src} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)} />
    </div>
  );
}
