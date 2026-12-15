import cn from "@/utils/cn";
import "./Thumb.css";

/** One clickable picture tile (opens it large via onOpen). selected = green border; mark = a small label in its corner. */
export default function Thumb({ src, alt, ratio = "9 / 16", selected = false, mark, onOpen, className }) {
  return (
    <button type="button" className={cn("ui-thumb", selected && "is-selected", className)} style={{ aspectRatio: ratio }} onClick={onOpen} aria-label={`Open ${alt}`}>
      <img src={src} alt={alt} loading="lazy" />
      {mark && <span className="ui-thumb__mark">{mark}</span>}
    </button>
  );
}
