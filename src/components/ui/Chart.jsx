import { useContext, useEffect, useId, useRef } from "react";
import ChartJS from "chart.js/auto";
import { ChartLinkContext } from "@/context/ChartLinkContext";
import useTheme from "@/hooks/useTheme";
import { chartColors, chartConfig, isCircular, litIndexes, viewData } from "@/services/chartService";
import "./Chart.css";

/**
 * One chart, drawn with Chart.js in the theme's colours. Use ChartCard for the full thing (title, legend, type switch,
 * download); use this alone only for a bare chart.
 *  type: bar | hbar | line | area | doughnut | pie | radar
 *  labels: ["Lego", "Painting"]          series: [{ name: "Videos", values: [8, 4] }]   (several series = several colours)
 *  format(value): how a number is written on axes and tooltips. max: fix the top of the scale (10 for scores).
 *  stacked: series sit on top of each other (bar / hbar).
 *  hidden: Set of indexes switched off (slices for doughnut / pie, series otherwise).
 *  links: for each label, the ids of the things it is about (for example video ids). Inside a <ChartGroup>, pointing at a
 *    mark lights up every mark in every chart that is about the same thing; a click keeps it lit (and pointing then
 *    changes nothing until it is let go).
 *  onReady(chart): the Chart.js object, for exporting.
 *  onActive(index): which label is pointed at or picked right now (-1 = none), for showing its numbers outside the plot.
 *  tooltip: false switches the floating tooltip off (do that when you show the numbers yourself, so nothing covers the marks).
 * The bar, point or slice under the mouse grows. The chart redraws by itself when the theme changes.
 */
export default function Chart({ type = "bar", labels, series, links, format = (v) => String(v), max, stacked = false, hidden, height = 200, tooltip = true, onReady, onActive, label }) {
  const canvas = useRef(null);
  const chart = useRef(null);
  const state = useRef({ on: null, locked: false }).current; // which marks are lit, and whether pointing is switched off; read by the chart
  const lastHover = useRef(-1);
  const lastTold = useRef(-1);
  const id = useId();
  const link = useContext(ChartLinkContext);
  const { resolved } = useTheme();
  const data = viewData(type, labels, series, links);
  const shape = JSON.stringify([type, data.labels, data.series, max ?? null, stacked, tooltip]);
  const live = useRef({});
  live.current = { format, onReady, onActive, link, links: data.links }; // the newest values, without redrawing the chart for them

  // The one label to show numbers for: the one lit up through the group if there is exactly one, else the one under the mouse.
  const tell = () => {
    const index = state.on ? (state.on.size === 1 ? [...state.on][0] : -1) : lastHover.current;
    if (index === lastTold.current) return;
    lastTold.current = index;
    live.current.onActive?.(index);
  };
  const pointAt = (index) => {
    if (index === lastHover.current) return;
    lastHover.current = index;
    const now = live.current;
    if (now.link && now.links) now.link.hover(index >= 0 ? now.links[index] : null, id);
    tell();
  };

  useEffect(() => {
    const [t, l, s, m, st, tip] = JSON.parse(shape);
    lastHover.current = -1;
    const made = new ChartJS(canvas.current, chartConfig({
      type: t, labels: l, series: s, max: m ?? undefined, stacked: st, tooltip: tip, state, colors: chartColors(),
      format: (v) => live.current.format(v),
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onHover: (_event, hit) => {
        pointAt(hit.length ? hit[0].index : -1);
        if (canvas.current) canvas.current.style.cursor = hit.length && live.current.link && live.current.links ? "pointer" : "default";
      },
      onClick: (event, hit, self) => {
        const now = live.current;
        if (!now.link || !now.links) return;
        // Nothing picked yet: the whole column counts, so thin bars are easy to pick. Something picked: only a click right
        // on a mark picks that one; a click on empty space in the chart lets go.
        const marks = now.link.locked ? self.getElementsAtEventForMode(event.native, "nearest", { intersect: true }, false) : hit;
        if (marks.length) now.link.pick(now.links[marks[0].index], id);
        else now.link.clear();
      },
    }));
    chart.current = made;
    live.current.onReady?.(made);
    return () => { made.destroy(); chart.current = null; live.current.onReady?.(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, resolved.palette, resolved.mode]);

  // legend switches
  useEffect(() => {
    const made = chart.current;
    if (!made) return;
    const off = hidden || new Set();
    const [t, l, s] = JSON.parse(shape);
    if (isCircular(t)) l.forEach((_, i) => { if (made.getDataVisibility(i) === off.has(i)) made.toggleDataVisibility(i); });
    else s.forEach((_, i) => made.setDatasetVisibility(i, !off.has(i)));
    made.update();
  }, [hidden, shape, resolved.palette, resolved.mode]);

  // what is pointed at or picked anywhere in the group: light the same thing up here, with its numbers
  const active = link?.active || null;
  const locked = Boolean(link?.locked);
  const linkKey = JSON.stringify(data.links || null);
  useEffect(() => {
    const made = chart.current;
    if (!made) return;
    const on = litIndexes(JSON.parse(linkKey), active?.ids);
    state.on = on;
    // While something is picked, a linked chart stops reacting to the mouse moving (only clicks), so the picked mark stays.
    state.locked = locked && linkKey !== "null";
    if (state.locked) { made.setActiveElements([]); lastHover.current = -1; }
    tell();
    const pointingHere = active?.hovering && active.source === id; // then the chart shows its own tooltip
    if (tooltip && !pointingHere) {
      const index = on && on.size === 1 ? [...on][0] : -1;
      const marks = index < 0 ? [] : made.data.datasets.map((_, d) => ({ datasetIndex: d, index }))
        .filter((m) => made.isDatasetVisible(m.datasetIndex) && made.getDataVisibility(index) && made.getDatasetMeta(m.datasetIndex).data[index]);
      const first = marks[0] && made.getDatasetMeta(marks[0].datasetIndex).data[index];
      made.tooltip?.setActiveElements(marks, first ? first.tooltipPosition(true) : { x: 0, y: 0 });
    }
    made.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, locked, linkKey, shape, tooltip, resolved.palette, resolved.mode]);

  return (
    <div className="ui-chart" style={{ height }} data-chart-keep onMouseLeave={() => pointAt(-1)}>
      <canvas ref={canvas} role="img" aria-label={label} />
    </div>
  );
}
