import cn from "@/utils/cn";
import CopyButton from "./CopyButton";
import "./CopyText.css";

/** Long text (path, command, id) cut with "..." plus a copy button. Hover shows the full text. `label` shows something shorter than what is copied. */
export default function CopyText({ text, label, mono = true, maxWidth, className }) {
  if (!text) return null;
  return (
    <span className={cn("ui-copy", className)} style={maxWidth ? { maxWidth } : undefined}>
      <span className={cn("ui-copy__text", mono && "mono")} title={text}>{label ?? text}</span>
      <CopyButton text={text} label="Copy" />
    </span>
  );
}
