import { useState } from "react";
import { Play } from "lucide-react";
import cn from "@/utils/cn";
import Badge from "./Badge";
import Lightbox from "./Lightbox";
import "./MediaGrid.css";

/**
 * Grid of pictures or video clips. Click a tile to open it large (Lightbox). Video tiles play, muted, while the mouse is on them.
 * items: [{ url, name, caption?, poster?, badge?, kind? }]. kind: "image" | "video" (default for all items).
 * min: smallest tile width in px. ratio: tile shape ("9 / 16", "16 / 9", "1 / 1"). fit: cover | contain.
 * groupBy (optional): item => group key. Splits the grid into titled sections (sorted by key), each with its count;
 * groupLabel: key => section title (default: the key). One Lightbox still steps through every item in section order.
 * Without groupBy the grid is one plain grid, exactly as before.
 */
export default function MediaGrid({ items, kind = "image", min = 104, ratio = "9 / 16", fit = "cover", showNames = true, groupBy, groupLabel = (k) => k }) {
  const [open, setOpen] = useState(null);
  const all = items.map((it) => ({ kind, ...it }));
  // grouped: sections in key order; the Lightbox list follows the same order so arrows move section by section
  const groups = groupBy ? [...all.reduce((m, it) => m.set(groupBy(it), [...(m.get(groupBy(it)) || []), it]), new Map())].sort(([a], [b]) => String(a).localeCompare(String(b), undefined, { numeric: true })) : null;
  const list = groups ? groups.flatMap(([, g]) => g) : all;
  const grid = { gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` };

  const tile = (it, i) => (
    <button key={it.url} type="button" className="ui-media__tile" onClick={() => setOpen(i)} title={it.caption || it.name}>
      <span className={cn("ui-media__frame", fit === "contain" && "is-contain")} style={{ aspectRatio: ratio }}>
        {it.kind === "video" ? (
          <video src={it.poster ? it.url : `${it.url}#t=0.1`} poster={it.poster || undefined} muted loop playsInline preload={it.poster ? "none" : "metadata"}
            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />
        ) : (
          <img src={it.url} alt={it.caption || it.name} loading="lazy" decoding="async" />
        )}
        {it.kind === "video" && <span className="ui-media__play"><Play size={12} aria-hidden="true" /></span>}
        {it.badge && <Badge className="ui-media__badge" tone={it.badge === "dropped" ? "warning" : "success"}>{it.badge}</Badge>}
      </span>
      {showNames && <span className="ui-media__name">{it.name}</span>}
    </button>
  );

  let at = 0;   // running index into list, so each tile opens itself in the shared Lightbox
  return (
    <>
      {groups ? (
        <div className="ui-media__groups">
          {groups.map(([key, g]) => (
            <section key={key} className="ui-media__group">
              <h3 className="ui-media__group-title">{groupLabel(key)}<span className="ui-media__group-count">{g.length}</span></h3>
              <div className="ui-media" style={grid}>{g.map((it) => tile(it, at++))}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="ui-media" style={grid}>{list.map((it, i) => tile(it, i))}</div>
      )}
      {open != null && <Lightbox items={list} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
