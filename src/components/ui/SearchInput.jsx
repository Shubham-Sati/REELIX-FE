import { Search, X } from "lucide-react";
import cn from "@/utils/cn";
import "./Field.css";

export default function SearchInput({ value, onChange, placeholder = "Search", className, ...rest }) {
  return (
    <label className={cn("ui-field ui-field--search", className)}>
      <Search size={14} aria-hidden="true" />
      <input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} {...rest} />
      {value && (
        <button type="button" className="ui-field__clear" aria-label="Clear search" onClick={() => onChange("")}>
          <X size={12} aria-hidden="true" />
        </button>
      )}
    </label>
  );
}
