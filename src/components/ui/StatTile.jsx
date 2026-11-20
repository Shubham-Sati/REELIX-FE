import "./StatTile.css";

/** One headline number: label on top, big value, small hint under it. */
export default function StatTile({ label, value, hint, icon: Icon }) {
  return (
    <div className="ui-stat">
      <div className="ui-stat__label">
        {Icon && <Icon size={13} aria-hidden="true" />}
        <span>{label}</span>
      </div>
      <div className="ui-stat__value num">{value}</div>
      {hint && <div className="ui-stat__hint">{hint}</div>}
    </div>
  );
}
