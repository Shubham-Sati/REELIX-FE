import cn from "@/utils/cn";
import "./Segmented.css";

/** Pick one of a few options. options: [{ value, label, icon? }]. `iconOnly` hides the words (they stay as tooltips). */
export default function Segmented({ options, value, onChange, label, iconOnly = false, className }) {
  return (
    <div className={cn("ui-seg", className)} role="radiogroup" aria-label={label}>
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} title={text} aria-label={iconOnly ? text : undefined}
          className={cn("ui-seg__item", value === v && "is-active")} onClick={() => onChange(v)}>
          {Icon && <Icon size={13} aria-hidden="true" />}
          {!iconOnly && <span>{text}</span>}
        </button>
      ))}
    </div>
  );
}
