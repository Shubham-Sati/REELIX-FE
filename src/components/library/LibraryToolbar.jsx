import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { LayoutGrid, RotateCcw, Rows3 } from "lucide-react";
import { Button, DatePicker, SearchInput, Segmented, Select } from "@/components/ui";
import { DEFAULT_FILTERS, resetFilters, selectFilters, selectVideos, selectView, setFilter, setView } from "@/redux/librarySlice";
import { LOOKS, STYLES } from "@/data/looks";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "score", label: "Best score" },
  { value: "title", label: "Title" },
];
const VIEW_OPTIONS = [
  { value: "grid", label: "Grid", icon: LayoutGrid },
  { value: "table", label: "Table", icon: Rows3 },
];

/**
 * Search and filters above the lists. `full` = show the video filters (look, style, date, sort, view).
 * `nouns` = the plural, when it is not just noun + s. `pager` = page buttons, shown just left of the count.
 */
export default function LibraryToolbar({ full = true, count, noun = "video", nouns = `${noun}s`, pager }) {
  const dispatch = useDispatch();
  const filters = useSelector(selectFilters);
  const view = useSelector(selectView);
  const { items } = useSelector(selectVideos);
  const set = (patch) => dispatch(setFilter(patch));
  const looks = useMemo(() => [{ value: "all", label: "All" }, ...[...new Set(items.map((v) => v.look))].map((id) => ({ value: id, label: LOOKS[id]?.short || id }))], [items]);
  const styles = useMemo(() => [{ value: "all", label: "All" }, ...[...new Set(items.map((v) => v.style))].map((id) => ({ value: id, label: STYLES[id] || id }))], [items]);
  const days = useMemo(() => new Set(items.map((v) => v.date)), [items]);
  const changed = Object.keys(DEFAULT_FILTERS).some((k) => filters[k] !== DEFAULT_FILTERS[k]);

  return (
    <div className="lib-toolbar">
      <SearchInput value={filters.query} onChange={(query) => set({ query })} placeholder={`Search ${nouns}`} />
      {full && (
        <>
          <Select label="Look" value={filters.look} onChange={(look) => set({ look })} options={looks} />
          <Select label="Style" value={filters.style} onChange={(style) => set({ style })} options={styles} />
          <DatePicker label="From" value={filters.from} onChange={(from) => set({ from })} marked={days} />
          <Select label="Sort" value={filters.sort} onChange={(sort) => set({ sort })} options={SORT_OPTIONS} />
        </>
      )}
      {changed && <Button variant="ghost" icon={RotateCcw} onClick={() => dispatch(resetFilters())}>Reset</Button>}
      <span className="grow" />
      {pager}
      {count != null && <span className="muted num">{count} {count === 1 ? noun : nouns}</span>}
      {full && <Segmented label="View" iconOnly options={VIEW_OPTIONS} value={view} onChange={(v) => dispatch(setView(v))} />}
    </div>
  );
}
