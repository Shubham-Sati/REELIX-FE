import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import cn from "@/utils/cn";
import IconButton from "./IconButton";
import "./Modal.css";

/**
 * Dialog in the middle of the screen. size: sm | md | lg | xl. `footer` holds the buttons.
 * Esc, the X and a click outside all close it. `sticky` switches off the click outside (only for a dialog that must be answered).
 */
export default function Modal({ title, subtitle, size = "md", sticky = false, onClose, footer, children }) {
  const panel = useRef(null);
  // onClose is usually a new function on every render. Keep the newest one in a ref, so the effect below runs only once
  // (when the dialog opens). If it re-ran on every render it would move the focus back to the dialog after each typed letter.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus(); // keep an autoFocus field focused
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, []);

  return createPortal(
    <div className="ui-modal" onMouseDown={(e) => { if (!sticky && e.target === e.currentTarget) onClose(); }}>
      <div ref={panel} className={cn("ui-modal__panel", `ui-modal__panel--${size}`)} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} tabIndex={-1}>
        <header className="ui-modal__head">
          <div className="grow">
            <h2 className="ui-modal__title">{title}</h2>
            {subtitle && <div className="ui-modal__sub">{subtitle}</div>}
          </div>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </header>
        <div className="ui-modal__body">{children}</div>
        {footer && <footer className="ui-modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
