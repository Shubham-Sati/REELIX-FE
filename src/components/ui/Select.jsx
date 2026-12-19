import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import cn from "@/utils/cn";
import "./Field.css";
import "./Select.css";

/**
 * Our own drop-down (not the browser's). options: [{ value, label, hint? }]. `label` is shown inside the control, before the value.
 * Keyboard: Enter / Space / arrows open it, arrows move, Enter picks, Esc closes, a letter jumps to the option starting with it.
 * `multiple` (off by default) turns it into a list with a checkbox on every option: `value` is then an array and
 * `onChange` gets the new array (in the order of `options`). The list stays open while you tick, has "Select all" and
 * "Clear" on top, and the control shows how many are ticked ("All 12", "5 of 12", "None").
 * `flip` (off by default) is for a Select near the bottom of a box that cuts off what sticks out (a dialog body): the list
 * opens upward when there is more room above, and is never taller than the room it has.
 */
export default function Select({ label, value, onChange, options, multiple = false, flip = false, className }) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [place, setPlace] = useState(null);   // flip only: { up, max } worked out each time the list opens
  const box = useRef(null);
  const listId = useId();
  const ticked = multiple ? new Set(value) : null;
  const selected = multiple ? -1 : options.findIndex((o) => o.value === value);
  const isOn = (i) => (multiple ? ticked.has(options[i].value) : i === selected);
  const shown = !multiple ? options[selected]?.label ?? "" : ticked.size === 0 ? "None" : ticked.size >= options.length ? `All ${options.length}` : `${ticked.size} of ${options.length}`;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const show = () => {
    setCursor(Math.max(0, selected));
    if (flip && box.current) {   // the nearest box that cuts off overflow, else the window
      let p = box.current.parentElement;
      while (p && p !== document.body && !/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
      const area = p && p !== document.body ? p.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      const r = box.current.getBoundingClientRect();
      const below = area.bottom - r.bottom - 8, above = r.top - area.top - 8;
      const want = Math.min(260, options.length * 30 + 10);
      setPlace(below >= want || below >= above ? { up: false, max: Math.min(260, below) } : { up: true, max: Math.min(260, above) });
    }
    setOpen(true);
  };
  const pick = (i) => {
    if (multiple) { // tick or untick, and stay open
      if (options[i]) onChange(options.filter((o, n) => (n === i ? !ticked.has(o.value) : ticked.has(o.value))).map((o) => o.value));
      return;
    }
    if (options[i]) onChange(options[i].value);
    setOpen(false);
  };
  const onKeyDown = (e) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === "Escape" || e.key === "Tab") { setOpen(false); return; }
    e.preventDefault();
    if (e.key === "ArrowDown") setCursor((c) => Math.min(options.length - 1, c + 1));
    else if (e.key === "ArrowUp") setCursor((c) => Math.max(0, c - 1));
    else if (e.key === "Home") setCursor(0);
    else if (e.key === "End") setCursor(options.length - 1);
    else if (e.key === "Enter" || e.key === " ") pick(cursor);
    else if (e.key.length === 1) {
      const hit = options.findIndex((o) => String(o.label).toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit >= 0) setCursor(hit);
    }
  };

  return (
    <div className={cn("ui-select", className)} ref={box}>
      <button type="button" className={cn("ui-field ui-field--button", open && "is-open")} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={label ? `${label}: ${shown}` : undefined} aria-activedescendant={open && cursor >= 0 ? `${listId}-${cursor}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}>
        {label && <span className="ui-field__label">{label}</span>}
        <span className="ui-select__value">{shown}</span>
        <ChevronDown size={13} aria-hidden="true" className="ui-select__chevron" />
      </button>
      {open && (
        <ul className={cn("ui-select__list", multiple && "ui-select__list--multi", place?.up && "ui-select__list--up")} style={place ? { maxHeight: Math.max(120, place.max) } : undefined} role="listbox" id={listId} aria-label={label} aria-multiselectable={multiple || undefined}>
          {multiple && (
            <li role="presentation" className="ui-select__all">
              <button type="button" tabIndex={-1} disabled={ticked.size >= options.length} onMouseDown={(e) => { e.preventDefault(); onChange(options.map((o) => o.value)); }}>Select all</button>
              <button type="button" tabIndex={-1} disabled={ticked.size === 0} onMouseDown={(e) => { e.preventDefault(); onChange([]); }}>Clear</button>
            </li>
          )}
          {options.map((o, i) => (
            <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={isOn(i)} className={cn("ui-select__option", i === cursor && "is-cursor", !multiple && i === selected && "is-selected")}
              onMouseEnter={() => setCursor(i)} onMouseDown={(e) => { e.preventDefault(); pick(i); }}>
              {multiple && <span className={cn("ui-select__box", isOn(i) && "is-on")} aria-hidden="true">{isOn(i) && <Check size={11} />}</span>}
              <span className={multiple ? "ui-select__text" : undefined}>{o.label}</span>
              {multiple && o.hint && <span className="ui-select__hint">{o.hint}</span>}
              {i === selected && <Check size={13} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
