import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import cn from "@/utils/cn";
import "./Table.css";

/**
 * The only table. columns: [{ key, header, render?(row), sortValue?(row), align?, width?, wide?, nowrap? }]
 * rows: array of objects. Click a header with sortValue to sort. maxHeight makes the body scroll under a sticky header.
 */
export default function Table({ columns, rows, rowKey, onRowClick, maxHeight, empty = "Nothing to show.", className }) {
  const [sort, setSort] = useState(null); // { key, dir }
  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = col.sortValue(a);
      const y = col.sortValue(b);
      if (x == null) return 1;
      if (y == null) return -1;
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir;
    });
  }, [rows, columns, sort]);
  const toggle = (key) => setSort((s) => (s?.key === key ? (s.dir === "asc" ? { key, dir: "desc" } : null) : { key, dir: "asc" }));

  return (
    <div className={cn("ui-table__wrap", className)} style={maxHeight ? { maxHeight } : undefined}>
      <table className="ui-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={c.width ? { width: c.width } : undefined} className={cn(c.align === "right" && "is-right")}
                aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {c.sortValue ? (
                  <button type="button" className="ui-table__sort" onClick={() => toggle(c.key)}>
                    {c.header}
                    {sort?.key === c.key && (sort.dir === "asc" ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />)}
                  </button>
                ) : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={rowKey ? rowKey(row) : i} className={cn(onRowClick && "is-clickable")} onClick={onRowClick ? () => onRowClick(row) : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={cn(c.align === "right" && "is-right", c.wide && "is-wide", c.nowrap && "is-nowrap")}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
          {!sorted.length && (
            <tr><td colSpan={columns.length} className="ui-table__empty">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
