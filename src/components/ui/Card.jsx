import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import useScrollHandOff from "@/hooks/useScrollHandOff";
import cn from "@/utils/cn";
import "./Card.css";

/**
 * The one surface for content. Optional header: title, subtitle, actions (buttons on the right).
 * Extras, all off by default, so a card that does not ask for them looks and behaves exactly as before:
 *  - collapsible: the title (and its arrow) opens and closes the body. `defaultOpen` sets how it starts.
 *    To control it from outside, pass `open` and `onToggle(nextOpen)` instead. A closed card does not draw its body,
 *    so heavy content (pictures, players) only loads when the card is opened. Needs a title.
 *  - maxHeight: the body never grows taller than this (px or any CSS length) and gets its own scrollbar when the content
 *    is longer. When you reach the end of it, the page carries on scrolling.
 */
export default function Card({ title, subtitle, actions, padded = true, collapsible = false, defaultOpen = true, open, onToggle, maxHeight, as: Tag = "section", className, children, ...rest }) {
  const [inner, setInner] = useState(defaultOpen);
  const canFold = collapsible && Boolean(title);
  const isOpen = !canFold || (open ?? inner);
  const toggle = () => { if (open === undefined) setInner(!isOpen); onToggle?.(!isOpen); };
  const body = useRef(null);
  useScrollHandOff(body, maxHeight != null && isOpen); // at the end of a scrolling body, the page carries on

  return (
    <Tag className={cn("ui-card", canFold && "ui-card--foldable", canFold && !isOpen && "is-closed", className)} {...rest}>
      {(title || actions) && (
        <header className="ui-card__head">
          <div className={cn("grow", canFold && "ui-card__fold")} onClick={canFold ? toggle : undefined}>
            {title && (
              <h3 className="ui-card__title">
                {canFold ? (
                  <button type="button" className="ui-card__toggle" aria-expanded={isOpen} onClick={(e) => { e.stopPropagation(); toggle(); }}>
                    <ChevronDown size={14} aria-hidden="true" className="ui-card__chevron" />
                    <span>{title}</span>
                  </button>
                ) : title}
              </h3>
            )}
            {subtitle && <p className="ui-card__sub">{subtitle}</p>}
          </div>
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      {isOpen && (
        <div ref={body} className={cn("ui-card__body", padded && "ui-card__body--padded", maxHeight != null && "ui-card__body--scroll")} style={maxHeight != null ? { maxHeight } : undefined}>
          {children}
        </div>
      )}
    </Tag>
  );
}
