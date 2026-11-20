import cn from "@/utils/cn";
import "./VideoPlayer.css";

/** The main video player (with controls). ratio = the shape of the video, for example "9 / 16". */
export default function VideoPlayer({ src, poster, ratio = "9 / 16", className, ...rest }) {
  return (
    <div className={cn("ui-video", className)} style={{ aspectRatio: ratio }}>
      <video src={src} poster={poster || undefined} controls playsInline preload="metadata" {...rest} />
    </div>
  );
}
