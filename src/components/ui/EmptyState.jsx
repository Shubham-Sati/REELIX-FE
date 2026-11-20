import "./EmptyState.css";

/** Shown when there is nothing to list, or when loading failed. */
export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="ui-empty">
      {Icon && <Icon size={22} aria-hidden="true" />}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
