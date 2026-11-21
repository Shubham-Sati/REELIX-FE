import cn from "@/utils/cn";
import "./ChartLegend.css";

/**
 * The legend of a chart, as real buttons: click one to switch that series or slice off and on.
 * items: [{ label, value?, color }] (color is a CSS colour, for example slotVar(0)). hidden: Set of indexes switched off.
 * onToggle(index), onPoint(index or -1). `vertical` stacks the items (next to a ring or pie).
 */
export default function ChartLegend({ items, hidden, onToggle, onPoint, vertical = false, className }) {
  return (
    <ul className={cn("ui-legend", vertical && "ui-legend--vertical", className)} data-chart-keep onMouseLeave={onPoint ? () => onPoint(-1) : undefined}>
      {items.map((item, i) => {
        const off = Boolean(hidden?.has(i));
        return (
          <li key={i}>{/* by position: two videos can have the same title */}
            <button type="button" className={cn("ui-legend__item", off && "is-off")} aria-pressed={!off} title={`${item.label}${item.value != null ? `: ${item.value}` : ""} (click to ${off ? "show" : "hide"})`}
              onClick={() => onToggle?.(i)} onMouseEnter={onPoint ? () => onPoint(i) : undefined}>
              <span className="ui-legend__dot" style={{ background: item.color }} aria-hidden="true" />
              <span className="ui-legend__label">{item.label}</span>
              {item.value != null && <span className="ui-legend__value">{item.value}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
