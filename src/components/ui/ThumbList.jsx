import { useState } from "react";
import { X } from "lucide-react";
import IconButton from "./IconButton";
import cn from "@/utils/cn";
import "./ThumbList.css";

/**
 * A row of picture tiles that can be reordered by dragging and removed with ×. items: [{ key, url, label }].
 * onReorder(keys) after a drag, onRemove(key) on ×. `slots` = always show this many places (empty ones dashed).
 * `firstLabel` = a tag on the first tile (e.g. "main"). Disabled while `busy`.
 */
export default function ThumbList({ items, onReorder, onRemove, slots = 0, firstLabel, busy = false }) {
  const [drag, setDrag] = useState(null);
  const drop = (to) => {
    if (drag == null || drag === to || busy) return setDrag(null);
    const keys = items.map((i) => i.key);
    const [moved] = keys.splice(drag, 1);
    keys.splice(to, 0, moved);
    setDrag(null);
    onReorder?.(keys);
  };
  const empty = Math.max(0, slots - items.length);
  return (
    <div className="ui-thumbs" style={{ gridTemplateColumns: `repeat(${Math.max(slots, items.length, 1)}, minmax(0, 1fr))` }}>
      {items.map((item, i) => (
        <div key={item.key} className={cn("ui-thumbs__tile", drag === i && "is-dragging")} draggable={!busy && Boolean(onReorder)}
          onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} onDragEnd={() => setDrag(null)} title={item.label}>
          <img src={item.url} alt={item.label || ""} />
          {i === 0 && firstLabel && <span className="ui-thumbs__tag">{firstLabel}</span>}
          {onRemove && <IconButton size="sm" icon={X} label={`Remove ${item.label || "picture"}`} className="ui-thumbs__x" disabled={busy} onClick={() => onRemove(item.key)} />}
        </div>
      ))}
      {Array.from({ length: empty }, (_, i) => <div key={`e${i}`} className="ui-thumbs__tile is-empty" aria-hidden="true" />)}
    </div>
  );
}
