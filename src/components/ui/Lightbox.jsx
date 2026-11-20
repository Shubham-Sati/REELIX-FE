import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import IconButton from "./IconButton";
import CopyText from "./CopyText";
import "./Lightbox.css";

/** Full-screen viewer for pictures and videos. items: [{ url, name, caption?, kind? }]. Left / right arrows move, Esc closes. */
export default function Lightbox({ items, index, onIndex, onClose }) {
  const item = items[index];
  const many = items.length > 1;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && many) onIndex((index + 1) % items.length);
      if (e.key === "ArrowLeft" && many) onIndex((index - 1 + items.length) % items.length);
    };
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, [index, items.length, many, onClose, onIndex]);

  if (!item) return null;
  return createPortal(
    <div className="ui-lightbox" role="dialog" aria-modal="true" aria-label={item.name} onClick={onClose}>
      <div className="ui-lightbox__bar" onClick={(e) => e.stopPropagation()}>
        <span className="ui-lightbox__count num">{index + 1} / {items.length}</span>
        <CopyText text={item.name} maxWidth={320} />
        <span className="grow" />
        <IconButton icon={X} label="Close" onClick={onClose} />
      </div>
      <div className="ui-lightbox__stage">
        {many && <IconButton icon={ChevronLeft} label="Previous" size="lg" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + items.length) % items.length); }} />}
        <figure onClick={(e) => e.stopPropagation()}>
          {item.kind === "video"
            ? <video key={item.url} src={item.url} poster={item.poster || undefined} controls autoPlay loop playsInline />
            : <img key={item.url} src={item.url} alt={item.caption || item.name} />}
          {item.caption && <figcaption>{item.caption}</figcaption>}
        </figure>
        {many && <IconButton icon={ChevronRight} label="Next" size="lg" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % items.length); }} />}
      </div>
    </div>,
    document.body,
  );
}
