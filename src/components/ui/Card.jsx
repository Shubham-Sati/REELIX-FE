import cn from "@/utils/cn";
import "./Card.css";

/** The one surface for content. Optional header: title, subtitle, actions (buttons on the right). */
export default function Card({ title, subtitle, actions, padded = true, as: Tag = "section", className, children, ...rest }) {
  return (
    <Tag className={cn("ui-card", className)} {...rest}>
      {(title || actions) && (
        <header className="ui-card__head">
          <div className="grow">
            {title && <h3 className="ui-card__title">{title}</h3>}
            {subtitle && <p className="ui-card__sub">{subtitle}</p>}
          </div>
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      <div className={cn("ui-card__body", padded && "ui-card__body--padded")}>{children}</div>
    </Tag>
  );
}
