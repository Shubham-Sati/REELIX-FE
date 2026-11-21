import { useId } from "react";
import cn from "@/utils/cn";
import "./Field.css";

/** Labelled text box. multiline = a taller box. `error` (red, with the reason) replaces `hint`. `count` shows used / max letters. */
export default function TextField({ label, value, onChange, hint, error, multiline = false, rows = 3, maxLength, className, ...rest }) {
  const id = useId();
  const Tag = multiline ? "textarea" : "input";
  return (
    <div className={cn("ui-textfield", error && "has-error", className)}>
      <div className="ui-textfield__top">
        <label htmlFor={id}>{label}</label>
        {maxLength && <span className="num">{value.length}/{maxLength}</span>}
      </div>
      <Tag id={id} className="ui-textfield__input" value={value} onChange={(e) => onChange(e.target.value)} rows={multiline ? rows : undefined}
        maxLength={maxLength} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...(multiline ? {} : { type: "text" })} {...rest} />
      <p id={`${id}-note`} className="ui-textfield__note">{error || hint}</p>
    </div>
  );
}
