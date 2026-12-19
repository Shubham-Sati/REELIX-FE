import cn from "@/utils/cn";
import "./Avatar.css";

/** A round picture for a channel (or a person). No picture: the first letters of the name. size: sm (20) | md (28) | lg (44). */
export default function Avatar({ src, name = "", size = "md", className }) {
  const letters = String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return src
    ? <img className={cn("ui-avatar", `ui-avatar--${size}`, className)} src={src} alt="" draggable="false" />
    : <span className={cn("ui-avatar", "ui-avatar--letters", `ui-avatar--${size}`, className)} aria-hidden="true">{letters}</span>;
}
