import { useEffect, useRef, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import cn from "@/utils/cn";
import Calendar from "./Calendar";
import { formatDate } from "@/utils/format";
import "./Field.css";
import "./DatePicker.css";

/** Date field with a pop-up calendar. value / onChange use "yyyy-mm-dd" ("" = no date). */
export default function DatePicker({ value, onChange, placeholder = "Any date", label, marked, className }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className={cn("ui-date", className)} ref={ref}>
      <button type="button" className="ui-field ui-field--button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <CalendarDays size={14} aria-hidden="true" />
        {label && <span className="ui-field__label">{label}</span>}
        <span className={cn(!value && "muted")}>{value ? formatDate(value) : placeholder}</span>
      </button>
      {value && (
        <button type="button" className="ui-field__clear ui-date__clear" aria-label="Clear date" onClick={() => onChange("")}>
          <X size={12} aria-hidden="true" />
        </button>
      )}
      {open && (
        <div className="ui-date__pop" role="dialog" aria-label="Choose a date">
          <Calendar value={value} marked={marked} onChange={(day) => { onChange(day); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}
