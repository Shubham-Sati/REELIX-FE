import cn from "@/utils/cn";
import "./Tabs.css";

/**
 * Tab bar. tabs: [{ id, label, count?, icon? }]. Left / right arrow keys move between tabs.
 * `sticky` keeps the bar at the top of the page (under the top bar) while its content scrolls.
 */
export default function Tabs({ tabs, value, onChange, label = "Sections", sticky = false, className }) {
  const onKeyDown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    onChange(next.id);
    e.currentTarget.querySelector(`[data-tab="${next.id}"]`)?.focus();
  };
  return (
    <div className={cn("ui-tabs", sticky && "ui-tabs--sticky", className)} role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map(({ id, label: text, count, icon: Icon }) => (
        <button key={id} type="button" role="tab" data-tab={id} aria-selected={value === id} tabIndex={value === id ? 0 : -1}
          className={cn("ui-tabs__tab", value === id && "is-active")} onClick={() => onChange(id)}>
          {Icon && <Icon size={14} aria-hidden="true" />}
          <span>{text}</span>
          {count != null && <span className="ui-tabs__count num">{count}</span>}
        </button>
      ))}
    </div>
  );
}
