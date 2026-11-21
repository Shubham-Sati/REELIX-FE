import "./ColumnChart.css";

/**
 * Upright bars for a count over time (per day, per week): one hue, the value written on top of every bar, the label under it.
 * data: [{ id, label, value, hint? }]. Hover shows the full text. For comparing named things use BarList instead.
 */
export default function ColumnChart({ data, format = (v) => v, height = 132, empty = "No data yet." }) {
  if (!data.length) return <p className="muted">{empty}</p>;
  const top = Math.max(1, ...data.map((d) => d.value || 0));
  return (
    <div className="ui-cols" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}>
      {data.map((d) => (
        <div key={d.id ?? d.label} className="ui-cols__col" title={`${d.label}: ${format(d.value)}${d.hint ? ` (${d.hint})` : ""}`}>
          <span className="ui-cols__value num">{format(d.value)}</span>
          <span className="ui-cols__bar" style={{ height: `${Math.max(2, ((d.value || 0) / top) * 100)}%` }} />
          <span className="ui-cols__label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
