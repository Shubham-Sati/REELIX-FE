import { useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react";
import useScrollHandOff from "@/hooks/useScrollHandOff";
import cn from "@/utils/cn";
import Pagination from "./Pagination";
import "./Table.css";

/**
 * The only table. columns: [{ key, header, render?(row), sortValue?(row), title?(row), align?, width?, wide?, nowrap? }]
 * rows: array of objects. A column with sortValue always shows a sort arrow in its header (so you can see it sorts, and
 * the column does not change width when you click it): click for A to Z, again for Z to A, again for the first order.
 * maxHeight makes the body scroll under a sticky header.
 * Extras, off by default:
 *  - pageSize: show that many rows at a time, with the shared Pagination under the table. Sorting sorts ALL rows, then
 *    pages. pageSizes (for example [10, 25, 50]) adds the "Per page" choice. noun names the rows ("videos").
 *    The last page is filled with empty rows, so the table keeps its height.
 *  - fixed: every column keeps one width (its `width` in px; columns without one share the rest, at least 160px each)
 *    and every row is one line of the same height (long text is cut with "...", give the column a title(row) for the
 *    full text on hover). A long column name may take two lines. Too narrow for all columns: it scrolls sideways. So nothing moves when
 *    the rows change: on sorting, on the next page, on a filter.
 */
export default function Table({ columns, rows, rowKey, onRowClick, maxHeight, pageSize, pageSizes, noun = "rows", fixed = false, empty = "Nothing to show.", className }) {
  const [sort, setSort] = useState(null); // { key, dir }
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const wrap = useRef(null);
  useScrollHandOff(wrap, Boolean(maxHeight)); // a table with its own scrollbar passes the scroll on at its end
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
  const toggle = (key) => { setPage(1); setSort((s) => (s?.key === key ? (s.dir === "asc" ? { key, dir: "desc" } : null) : { key, dir: "asc" })); };

  const perPage = pageSize ? size || pageSize : 0;
  const pages = perPage ? Math.max(1, Math.ceil(sorted.length / perPage)) : 1;
  const current = Math.min(page, pages); // fewer rows than before (a filter): fall back to the last page there is
  const visible = perPage ? sorted.slice((current - 1) * perPage, current * perPage) : sorted;
  const filler = perPage && pages > 1 ? perPage - visible.length : 0;
  // fixed: below this the table scrolls sideways instead of squeezing the columns that have no width of their own
  const minWidth = fixed ? columns.reduce((n, c) => n + (typeof c.width === "number" ? c.width : 160), 0) : undefined;

  const table = (
    <div ref={wrap} className={cn("ui-table__wrap", className)} style={maxHeight ? { maxHeight } : undefined}>
      <table className={cn("ui-table", fixed && "ui-table--fixed")} style={fixed ? { minWidth } : undefined}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={c.width ? { width: c.width } : undefined} className={cn(c.align === "right" && "is-right")}
                aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {c.sortValue ? (
                  <button type="button" className="ui-table__sort" onClick={() => toggle(c.key)}>
                    {c.header}
                    {sort?.key !== c.key ? <ChevronsUpDown size={12} aria-hidden="true" className="ui-table__idle" />
                      : sort.dir === "asc" ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
                  </button>
                ) : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, i) => (
            <tr key={rowKey ? rowKey(row) : i} className={cn(onRowClick && "is-clickable")} onClick={onRowClick ? () => onRowClick(row) : undefined}>
              {columns.map((c) => (
                <td key={c.key} title={c.title ? c.title(row) : undefined} className={cn(c.align === "right" && "is-right", c.wide && "is-wide", c.nowrap && "is-nowrap")}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
          {Array.from({ length: filler }, (_, i) => (
            <tr key={`filler-${i}`} className="ui-table__filler" aria-hidden="true"><td colSpan={columns.length}>&nbsp;</td></tr>
          ))}
          {!sorted.length && (
            <tr><td colSpan={columns.length} className="ui-table__empty">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
  if (!perPage) return table;
  return (
    <div className="ui-table__paged">
      {table}
      <Pagination page={current} pageSize={perPage} total={sorted.length} noun={noun} onPage={setPage}
        onPageSize={pageSizes ? (n) => { setSize(n); setPage(1); } : undefined} pageSizes={pageSizes} />
    </div>
  );
}
