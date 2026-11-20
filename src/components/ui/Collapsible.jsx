import { useState } from "react";
import { ChevronRight } from "lucide-react";
import cn from "@/utils/cn";
import "./Collapsible.css";

/** A title that opens and closes its content. The content is only drawn while open, so heavy media loads on demand. */
export default function Collapsible({ title, meta, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("ui-fold", open && "is-open")}>
      <button type="button" className="ui-fold__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <ChevronRight size={13} aria-hidden="true" />
        <span className="ui-fold__title">{title}</span>
        {meta && <span className="ui-fold__meta">{meta}</span>}
      </button>
      {open && <div className="ui-fold__body">{children}</div>}
    </div>
  );
}
