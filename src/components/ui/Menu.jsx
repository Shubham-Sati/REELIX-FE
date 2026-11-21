import { useEffect, useRef, useState } from "react";
import cn from "@/utils/cn";
import IconButton from "./IconButton";
import "./Menu.css";

/**
 * A small menu of things to DO (download, export ...). For choosing a VALUE use Select instead.
 * icon + label: the button that opens it. items: [{ label, icon?, disabled?, onSelect }]. align: which side the list lines up with.
 */
export default function Menu({ icon, label, items, align = "right", className }) {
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
      <IconButton icon={icon} label={label} aria-haspopup="menu" aria-expanded={open} active={open} onClick={() => setOpen((o) => !o)} />
      {open && (
        <ul className={cn("ui-menu__list", align === "left" && "is-left")} role="menu" aria-label={label}>
          {items.map(({ label: text, icon: Icon, disabled, onSelect }) => (
            <li key={text} role="none">
              <button type="button" role="menuitem" className="ui-menu__item" disabled={disabled} onClick={() => { setOpen(false); onSelect(); }}>
                {Icon && <Icon size={13} aria-hidden="true" />}
                <span>{text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
