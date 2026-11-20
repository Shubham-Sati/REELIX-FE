import { ChevronDown } from "lucide-react";
import cn from "@/utils/cn";
import "./Field.css";

/** Drop-down. options: [{ value, label }]. `label` is shown inside the control, before the value. */
export default function Select({ label, value, onChange, options, className, ...rest }) {
  return (
    <label className={cn("ui-field ui-field--select", className)}>
      {label && <span className="ui-field__label">{label}</span>}
      <select value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={13} aria-hidden="true" />
    </label>
  );
}
