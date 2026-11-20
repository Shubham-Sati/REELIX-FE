import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import cn from "@/utils/cn";
import IconButton from "./IconButton";
import { toIsoDay } from "@/utils/format";
import "./Calendar.css";

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

/** Month grid. value / onChange use "yyyy-mm-dd". `marked` is a Set of days that get a dot (for example days with videos). */
export default function Calendar({ value, onChange, marked }) {
  const start = value ? new Date(`${value}T00:00:00`) : new Date();
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const today = toIsoDay(new Date());
  const move = (step) => setView(({ y, m }) => { const d = new Date(y, m + step, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  return (
    <div className="ui-cal">
      <div className="ui-cal__head">
        <IconButton icon={ChevronLeft} label="Previous month" size="sm" onClick={() => move(-1)} />
        <span className="ui-cal__title">{monthName.format(first)}</span>
        <IconButton icon={ChevronRight} label="Next month" size="sm" onClick={() => move(1)} />
      </div>
      <div className="ui-cal__grid" role="grid">
        {WEEK.map((d) => <span key={d} className="ui-cal__dow">{d}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`pad${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const iso = toIsoDay(new Date(view.y, view.m, i + 1));
          return (
            <button key={iso} type="button" aria-pressed={iso === value} aria-label={iso}
              className={cn("ui-cal__day", iso === value && "is-selected", iso === today && "is-today", marked?.has(iso) && "is-marked")}
              onClick={() => onChange(iso)}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
