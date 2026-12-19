import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import cn from "@/utils/cn";
import Button from "./Button";
import IconButton from "./IconButton";
import "./Menu.css";

/**
 * A small menu of things to DO (download, export ...). For choosing a VALUE use Select instead.
 * icon + label: the button that opens it. items: [{ label, icon?, disabled?, onSelect }]. align: which side the list lines up with.
 * Off by default (19 Dec 2026, channel switcher): `trigger` (what the opener shows: a ghost button with this content and a
 * chevron, instead of the icon button), items with `media` (a picture before the label, e.g. an Avatar), `hint` (a second,
 * muted line), `checked` (a tick at the end) and `{ divider: true }` (a line between groups).
 */
export default function Menu({ icon, label, items, align = "right", trigger, className }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className={cn("ui-menu", className)} ref={box}>
      {trigger
        ? <Button variant="ghost" className="ui-menu__trigger" iconRight={ChevronDown} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} active={open} onClick={() => setOpen((o) => !o)}>{trigger}</Button>
        : <IconButton icon={icon} label={label} aria-haspopup="menu" aria-expanded={open} active={open} onClick={() => setOpen((o) => !o)} />}
      {open && (
        <ul className={cn("ui-menu__list", align === "left" && "is-left")} role="menu" aria-label={label}>
          {items.map(({ label: text, icon: Icon, disabled, onSelect, media, hint, checked, divider }, i) => (divider
            ? <li key={`divider-${i}`} role="separator" className="ui-menu__divider" />
            : (
              <li key={text} role="none">
                <button type="button" role={checked === undefined ? "menuitem" : "menuitemradio"} aria-checked={checked === undefined ? undefined : checked}
                  className={cn("ui-menu__item", (media || hint) && "has-media")} disabled={disabled} onClick={() => { setOpen(false); onSelect(); }}>
                  {Icon && <Icon size={13} aria-hidden="true" />}
                  {media}
                  {hint ? <span className="ui-menu__text"><span>{text}</span><span className="ui-menu__hint">{hint}</span></span> : <span>{text}</span>}
                  {checked && <Check size={13} className="ui-menu__check" aria-hidden="true" />}
                </button>
              </li>
            )))}
        </ul>
      )}
    </div>
  );
}
