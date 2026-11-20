import "./KeyValue.css";

/** Two-column list of facts. items: [[label, value]] (value can be text or a component). */
export default function KeyValue({ items }) {
  return (
    <dl className="ui-kv">
      {items.map(([label, value]) => (
        <div key={label} className="ui-kv__row">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
