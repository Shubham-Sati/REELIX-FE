import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import cn from "@/utils/cn";
import Button from "./Button";
import IconButton from "./IconButton";
import Select from "./Select";
import "./Pagination.css";

const WINDOW = 3; // page numbers on screen at once

/**
 * Page controls for a long list. Always the same shape:
 *   <  [...]  4  5  6  [...]  >
 * The previous arrow on the far left and the next arrow on the far right. Between them, three page numbers around the
 * current page. A "..." button stands for every page hidden on that side and jumps three pages that way; it is only
 * there when pages are hidden.
 *
 * page starts at 1. total = items in the whole list. `noun` names them ("shorts").
 * Parts can be switched off, so one list can have the buttons in one place and the rest in another:
 *   buttons={false} hides the page buttons; range={false} hides "1-12 of 40"; no onPageSize hides "Per page".
 * `inline` drops the top line and spacing, for use inside a toolbar row. Shows nothing when there is nothing to show.
 */
export default function Pagination({ page, pageSize, total, onPage, onPageSize, pageSizes = [12, 24, 48], noun = "items", buttons = true, range = true, inline = false }) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), count);
  const first = Math.min(Math.max(1, current - 1), Math.max(1, count - WINDOW + 1)); // first number of the window
  const numbers = Array.from({ length: Math.min(WINDOW, count) }, (_, i) => first + i);
  const last = numbers[numbers.length - 1];
  const showButtons = buttons && count > 1;
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);
  if (!total || (!showButtons && !range && !onPageSize)) return null;

  return (
    <nav className={cn("ui-pages", inline && "ui-pages--inline")} aria-label="Pages">
      {range && <span className="ui-pages__range num">{from === to ? from : `${from}-${to}`} of {total} {noun}</span>}
      {!inline && <span className="grow" />}
      {showButtons && (
        <div className="ui-pages__nav">
          <IconButton icon={ChevronLeft} label="Previous page" variant="secondary" disabled={current === 1} onClick={() => onPage(current - 1)} />
          {first > 1 && <IconButton icon={MoreHorizontal} label={`Earlier pages (1 to ${first - 1})`} onClick={() => onPage(Math.max(1, current - WINDOW))} />}
          {numbers.map((p) => (
            <Button key={p} variant={p === current ? "primary" : "ghost"} className="ui-pages__num" aria-label={`Page ${p}`} aria-current={p === current ? "page" : undefined} onClick={() => onPage(p)}>{String(p)}</Button>
          ))}
          {last < count && <IconButton icon={MoreHorizontal} label={`Later pages (${last + 1} to ${count})`} onClick={() => onPage(Math.min(count, current + WINDOW))} />}
          <IconButton icon={ChevronRight} label="Next page" variant="secondary" disabled={current === count} onClick={() => onPage(current + 1)} />
        </div>
      )}
      {onPageSize && <Select label="Per page" value={String(pageSize)} onChange={(v) => onPageSize(Number(v))} options={pageSizes.map((n) => ({ value: String(n), label: String(n) }))} />}
    </nav>
  );
}
