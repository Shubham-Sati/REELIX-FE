import { Link } from "react-router-dom";
import "./BarList.css";

/**
 * Horizontal bars for comparing sizes: one hue, every bar labelled with its name and value (no legend needed).
 * rows: [{ id, label, value, hint?, to? }]. `max` fixes the scale (for example 10 for scores).
 */
export default function BarList({ rows, max, format = (v) => v, empty = "No data yet." }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value || 0));
  if (!rows.length) return <p className="muted">{empty}</p>;
  return (
    <ul className="ui-bars">
      {rows.map((r) => {
        const Row = r.to ? Link : "div";
        return (
          <li key={r.id}>
            <Row className="ui-bars__row" to={r.to} title={`${r.label}: ${format(r.value)}${r.hint ? ` (${r.hint})` : ""}`}>
              <span className="ui-bars__label">{r.label}</span>
              <span className="ui-bars__track"><span className="ui-bars__fill" style={{ width: `${Math.max(0, Math.min(100, ((r.value || 0) / top) * 100))}%` }} /></span>
              <span className="ui-bars__value num">{r.value == null ? "-" : format(r.value)}</span>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}
