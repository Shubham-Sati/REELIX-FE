// Pure rules for charts: which types exist, which colour a series or slice gets, and the Chart.js settings for each type.
// No React here. components/ui/Chart.jsx draws with it, ChartCard and ChartLegend read the same colours from it.
import { color as parse } from "chart.js/helpers";

/** The chart types Chart can draw. ChartCard adds "table" as one more way to look at the same numbers. */
export const CHART_TYPES = ["bar", "hbar", "line", "area", "doughnut", "pie", "radar"];
export const CHART_NAMES = { bar: "Columns", hbar: "Bars", line: "Line", area: "Area", doughnut: "Ring", pie: "Pie", radar: "Radar", table: "Table" };
/** How many colours there are to tell things apart. A 9th thing is never a new colour: it goes into "Other". */
export const SLOTS = 8;
export const isCircular = (type) => type === "doughnut" || type === "pie";

/** The CSS colour of slot i, for HTML (legend squares). */
export const slotVar = (i) => `var(--chart-c${(i % SLOTS) + 1})`;

/** A colour made see-through, as a real value (a canvas cannot use var(--token) or color-mix). */
export function fade(value, amount) {
  const c = parse(value);
  return c.valid ? c.alpha(amount).rgbString() : value;
}

/** The theme's colours as real values, read from the CSS tokens at the moment of drawing. */
export function chartColors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    series: Array.from({ length: SLOTS }, (_, i) => v(`--chart-c${i + 1}`)), // to tell things apart, always in this order
    single: v("--chart-1") || v("--primary"), // one hue, for "how much"
    text: v("--surface-foreground"), muted: v("--muted-foreground"), grid: v("--border"), surface: v("--surface"), raised: v("--surface-elevated"),
  };
}

const round1 = (n) => Math.round(n * 10) / 10;

/** A name broken into at most two lines of about n letters (Chart.js draws a list as lines); the rest is cut with "…". */
export function twoLines(text, n) {
  const words = String(text).split(" ");
  let first = words.shift();
  while (words.length && `${first} ${words[0]}`.length <= n) first = `${first} ${words.shift()}`;
  if (first.length > n) return [`${first.slice(0, n - 1)}…`];
  const rest = words.join(" ");
  return rest ? [first, rest.length > n ? `${rest.slice(0, n - 1)}…` : rest] : [first];
}

/**
 * The numbers as this chart type shows them. A ring or pie shows one series and at most 8 slices: the smallest ones are
 * added up into "Other". Every other type shows everything as given. links (which things each label is about) follow along.
 */
export function viewData(type, labels, series, links) {
  if (!isCircular(type)) return { labels, series, links };
  const values = series[0]?.values || [];
  let rows = labels.map((label, i) => ({ label, value: values[i] ?? 0, ids: links?.[i] || [] }));
  if (rows.length > SLOTS) {
    const sorted = [...rows].sort((a, b) => b.value - a.value);
    const rest = sorted.slice(SLOTS - 1);
    rows = [...sorted.slice(0, SLOTS - 1), { label: `Other (${rest.length})`, value: round1(rest.reduce((n, r) => n + r.value, 0)), ids: rest.flatMap((r) => r.ids) }];
  }
  return { labels: rows.map((r) => r.label), series: [{ name: series[0]?.name, values: rows.map((r) => r.value) }], links: links ? rows.map((r) => r.ids) : undefined };
}

/** Which labels are about any of the active things. null = nothing in this chart is, so it stays as it is. */
export function litIndexes(links, activeIds) {
  if (!links || !activeIds) return null;
  const on = new Set();
  links.forEach((ids, i) => { if (ids?.some((id) => activeIds.has(id))) on.add(i); });
  return on.size ? on : null;
}

/**
 * The Chart.js settings for one chart.
 * state.on (a Set of label indexes, or null) is read while drawing: those marks grow and the others fade. It is how a
 * chart shows the video picked in ANOTHER chart, so it must stay the same object between draws. state.locked switches
 * pointing off while a pick is kept.
 */
export function chartConfig({ type, labels, series, format, max, stacked, tooltip = true, colors: c, still, state, onHover, onClick }) {
  const circular = isCircular(type);
  const multi = series.length > 1;
  const kind = type === "hbar" ? "bar" : type === "area" ? "line" : type;
  const lit = (i) => !state.on || state.on.has(i);
  const isOn = (i) => Boolean(state.on?.has(i));
  const short = (text, n) => (String(text).length > n ? `${String(text).slice(0, n - 1)}…` : text);
  const value = (parsed) => (typeof parsed === "number" ? parsed : type === "hbar" ? parsed.x : parsed.y ?? parsed.r);
  const write = (v) => (v == null ? "-" : format(v));
  const slot = (item) => (circular ? c.series[item.dataIndex % SLOTS] : multi ? c.series[item.datasetIndex % SLOTS] : c.single);

  const datasets = series.map((s, n) => {
    const own = multi ? c.series[n % SLOTS] : c.single;
    const of = (ctx) => (circular ? c.series[ctx.dataIndex % SLOTS] : own);
    const fill = (ctx) => (lit(ctx.dataIndex) ? of(ctx) : fade(of(ctx), 0.25));
    const base = { label: s.name, data: s.values };
    // slices: a 2px gap in the surface colour; the slice under the mouse (or picked elsewhere) moves out
    if (circular) return { ...base, backgroundColor: fill, hoverBackgroundColor: fill, borderColor: c.surface, hoverBorderColor: c.surface, borderWidth: 2, offset: (ctx) => (isOn(ctx.dataIndex) ? 12 : 0), hoverOffset: 12 };
    // bars: the one under the mouse (or picked elsewhere) grows a little
    if (kind === "bar") return { ...base, backgroundColor: fill, hoverBackgroundColor: fill, borderColor: c.surface, hoverBorderColor: c.surface, borderWidth: stacked ? 1 : 0, borderRadius: stacked ? 2 : 4, maxBarThickness: 28, inflateAmount: (ctx) => (ctx.active || isOn(ctx.dataIndex) ? 3 : 0) };
    // lines and radar: the point grows
    return { ...base, borderColor: own, borderWidth: 2, backgroundColor: fade(own, 0.16), fill: type === "area" || kind === "radar", tension: 0.3, spanGaps: true,
      pointBackgroundColor: (ctx) => (lit(ctx.dataIndex) ? own : fade(own, 0.35)), pointBorderColor: c.surface, pointBorderWidth: 2, pointRadius: (ctx) => (isOn(ctx.dataIndex) ? 7 : 3), pointHoverRadius: 7, pointHitRadius: 10 };
  });

  const grid = { color: fade(c.grid, 0.7) };
  const ticks = { color: c.muted, font: { size: 10 } };
  const valueAxis = { beginAtZero: true, max, stacked, grid, border: { display: false }, ticks: { ...ticks, maxTicksLimit: 5, callback: (v) => format(v) } };
  const labelAxis = { stacked, grid: { display: false }, border: { color: c.grid },
    // a name gets the room its column has: up to two short lines under a column, one line beside a bar
    ticks: { ...ticks, autoSkip: type !== "hbar" || labels.length > 12, maxRotation: 0,
      callback(v) {
        const name = this.getLabelForValue(v);
        if (type === "hbar") return short(name, Math.max(12, Math.floor(this.chart.width / 14)));
        return twoLines(name, Math.min(24, Math.max(7, Math.floor(this.chart.width / Math.max(labels.length, 1) / 5.5))));
      } } };

  return {
    type: kind,
    data: { labels, datasets },
    // while a pick is kept (state.locked), the chart ignores the mouse moving: no hover, no tooltip change. Clicks still count.
    plugins: [{ id: "keepPick", beforeEvent: (_chart, args) => (state.locked && args.event.type !== "click" ? false : undefined) }],
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: still ? false : { duration: 350 },
      indexAxis: type === "hbar" ? "y" : "x",
      layout: { padding: circular ? 4 : { top: 8, right: 8 } },
      ...(type === "doughnut" ? { cutout: "58%" } : {}),
      // the hit area is the whole column (or row), not only the mark, so thin bars are easy to point at
      interaction: circular ? { mode: "nearest", intersect: true } : { mode: "index", intersect: false, axis: kind === "radar" ? "r" : type === "hbar" ? "y" : "x" },
      onHover, onClick,
      plugins: {
        legend: { display: false }, // the legend is real HTML next to the chart (ChartLegend), so it can be clicked and read aloud
        tooltip: {
          enabled: tooltip, // off when the numbers are shown beside the chart instead (ChartCard's readout line)
          backgroundColor: c.raised, titleColor: c.text, bodyColor: c.text, footerColor: c.muted, borderColor: c.grid, borderWidth: 1, padding: 8, cornerRadius: 6,
          displayColors: multi || circular, boxWidth: 8, boxHeight: 8, boxPadding: 4,
          titleFont: { size: 12, weight: "600" }, bodyFont: { size: 12 }, footerFont: { size: 11, weight: "400" },
          callbacks: {
            title: (items) => short(items[0]?.label ?? "", 36), // a tooltip does not wrap, so a long name is cut (the table has it in full)
            label: (item) => ` ${multi ? `${item.dataset.label}: ` : ""}${write(value(item.parsed))}`,
            labelColor: (item) => ({ backgroundColor: slot(item), borderColor: slot(item), borderWidth: 0, borderRadius: 2 }),
            footer: (items) => (stacked && multi ? `Total: ${write(round1(items.reduce((n, item) => n + (value(item.parsed) || 0), 0)))}` : ""),
          },
        },
      },
      scales: circular ? {} : kind === "radar"
        ? { r: { beginAtZero: true, max, grid, angleLines: grid, ticks: { display: false }, pointLabels: { color: c.muted, font: { size: 10 }, callback: (l) => short(l, 12) } } }
        : type === "hbar" ? { x: valueAxis, y: labelAxis } : { x: labelAxis, y: valueAxis },
    },
  };
}
