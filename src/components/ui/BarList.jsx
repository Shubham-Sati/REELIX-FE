import { Link } from "react-router-dom";
import "./BarList.css";

/**
 * Horizontal bars for comparing sizes: one hue, every bar labelled with its name and value (no legend needed).
 * rows: [{ id, label, value, hint?, to?, mark? }]. `max` fixes the scale (for example 10 for scores).
 * `mark` is an optional second value on the same scale, drawn as a thin upright line (for example the score before fixes).
 * When rows have marks, pass `legend` = [what the bar is, what the line is] so nobody has to guess.
 */
export default function BarList({ rows, max, format = (v) => v, legend, empty = "No data yet." }) {
  const top = max ?? Math.max(1, ...rows.map((r) => Math.max(r.value || 0, r.mark || 0)));
  if (!rows.length) return <p className="muted">{empty}</p>;
  return (
    <>
    {legend && <p className="ui-bars__legend"><span className="ui-bars__key" /> {legend[0]} <span className="ui-bars__key ui-bars__key--mark" /> {legend[1]}</p>}
    <ul className="ui-bars">
      {rows.map((r) => {
        const Row = r.to ? Link : "div";
        return (
          <li key={r.id}>
            <Row className="ui-bars__row" to={r.to} title={`${r.label}: ${format(r.value)}${r.hint ? ` (${r.hint})` : ""}`}>
              <span className="ui-bars__label">{r.label}</span>
              <span className="ui-bars__track">
                <span className="ui-bars__fill" style={{ width: `${Math.max(0, Math.min(100, ((r.value || 0) / top) * 100))}%` }} />
                {r.mark != null && <span className="ui-bars__mark" style={{ left: `${Math.max(0, Math.min(100, (r.mark / top) * 100))}%` }} />}
              </span>
              <span className="ui-bars__value num">{r.value == null ? "-" : format(r.value)}</span>
            </Row>
          </li>
        );
      })}
    </ul>
    </>
  );
}
