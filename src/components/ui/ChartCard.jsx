import { useContext, useId, useRef, useState } from "react";
import { AreaChart, BarChart3, BarChartHorizontal, Donut, Download, FileImage, FileSpreadsheet, FileText, LineChart, Maximize2, PieChart, Radar, Table2 } from "lucide-react";
import { ChartLinkContext } from "@/context/ChartLinkContext";
import { CHART_NAMES, chartColors, isCircular, slotVar, SLOTS, viewData } from "@/services/chartService";
import cn from "@/utils/cn";
import { composeChartImage, fileSafe, saveCsv, savePdf, savePng } from "@/utils/exportChart";
import Card from "./Card";
import Chart from "./Chart";
import ChartLegend from "./ChartLegend";
import IconButton from "./IconButton";
import Menu from "./Menu";
import Modal from "./Modal";
import Segmented from "./Segmented";
import Table from "./Table";
import "./ChartCard.css";

const ICONS = { bar: BarChart3, hbar: BarChartHorizontal, line: LineChart, area: AreaChart, doughnut: Donut, pie: PieChart, radar: Radar, table: Table2 };

/**
 * A chart in a card, with everything around it. Every chart card is the same size, so a grid of them is even.
 *  - switch the chart type (the `types` you allow) or see the same numbers as a table
 *  - a legend you can click to hide a series or slice
 *  - open it larger, download it as PNG, PDF or CSV
 *  - the mark under the mouse grows and its name and numbers show in a line above the plot (not in a box over it, so
 *    the marks stay visible); inside a <ChartGroup> the same thing lights up in every chart.
 *    A pick is let go by a click anywhere outside a chart's plot; the card's own controls (type switch, legend, open
 *    larger, download) are marked data-chart-keep, so using them keeps the pick
 *  title, subtitle (text). types: ["bar", "line", ...] (first = shown first, or pass defaultType).
 *  labels, series, links, format, max, stacked: see Chart. labelHeader: the name of the label column in the table.
 *  detail(value): the number written out with its unit ("170 words"), for the readout line. The axis keeps the short
 *    `format`. Used for a single series, a slice, and the total of a stacked chart (several series show their legend colour).
 *  actions: extra controls for the header (for example a Select). empty: text when there is nothing to draw.
 */
export default function ChartCard({ title, subtitle, types = ["bar"], defaultType, labels, series, links, labelHeader = "Name", format = (v) => String(v), detail, max, stacked = false, height = 214, actions, empty = "Nothing to show yet.", className }) {
  const [type, setType] = useState(defaultType || types[0]);
  const [asTable, setAsTable] = useState(false);
  const [hidden, setHidden] = useState(() => new Set());
  const [big, setBig] = useState(false);
  const [pointed, setPointed] = useState(-1); // the label pointed at or picked, as the chart reports it
  const made = useRef(null);
  const legendId = useId();
  const link = useContext(ChartLinkContext);

  const write = (v) => (v == null ? "-" : format(v));
  const spell = (v) => (v == null ? "-" : (detail || format)(v)); // the number with its unit, where there is room for it
  const circular = isCircular(type);
  const data = viewData(type, labels, series, links);
  const none = !labels.length;
  const legend = circular
    ? data.labels.map((label, i) => ({ label, value: write(data.series[0].values[i]), color: slotVar(i), slot: i }))
    : series.length > 1 ? series.map((s, i) => ({ label: s.name, color: slotVar(i), slot: i })) : [];

  const show = (next) => {
    if (next === "table") { setAsTable(true); return; }
    if (isCircular(next) !== circular) setHidden(new Set()); // slices and series are counted differently
    setType(next);
    setAsTable(false);
  };
  const toggle = (i) => setHidden((was) => { const now = new Set(was); if (now.has(i)) now.delete(i); else now.add(i); return now; });
  const point = circular && link && data.links ? (i) => link.hover(i >= 0 ? data.links[i] : null, legendId) : undefined;

  const picture = () => {
    const c = chartColors();
    return composeChartImage({
      chartCanvas: made.current.canvas, title, subtitle: typeof subtitle === "string" ? subtitle : "",
      legend: legend.filter((_, i) => !hidden.has(i)).map((item) => ({ label: item.label, value: item.value, color: c.series[item.slot % SLOTS] })),
      colors: { background: c.surface, text: c.text, muted: c.muted },
    });
  };
  const fileName = fileSafe(title);
  const noPicture = none || asTable; // a picture needs the chart on screen
  const downloads = [
    { label: "Picture (PNG)", icon: FileImage, disabled: noPicture, onSelect: () => savePng(picture(), fileName) },
    { label: "Document (PDF)", icon: FileText, disabled: noPicture, onSelect: () => savePdf(picture(), fileName) },
    { label: "Numbers (CSV)", icon: FileSpreadsheet, disabled: none, onSelect: () => saveCsv(labels, series, fileName) },
  ];

  // The numbers of the mark pointed at or picked go in one line ABOVE the plot (never a box on top of it, which would
  // hide the marks): the name, then each series' value with its colour, and the total for a stacked chart.
  const at = pointed >= 0 && pointed < data.labels.length ? pointed : -1;
  const readout = at < 0 ? null : (
    <>
      <strong className="ui-chartcard__clip" title={data.labels[at]}>{data.labels[at]}</strong>
      {data.series.map((s, n) => (circular || hidden.has(n) ? null : (
        <span key={s.name} className="ui-chartcard__chip" title={s.name}>
          {data.series.length > 1 && <span className="ui-chartcard__dot" style={{ background: slotVar(n) }} aria-hidden="true" />}
          {data.series.length > 1 ? write(s.values[at]) : spell(s.values[at])}
        </span>
      )))}
      {circular && <span className="ui-chartcard__chip"><span className="ui-chartcard__dot" style={{ background: slotVar(at) }} aria-hidden="true" />{spell(data.series[0].values[at])}</span>}
      {stacked && data.series.length > 1 && <span className="ui-chartcard__chip ui-chartcard__chip--total">= {spell(data.series.reduce((sum, s, n) => sum + (hidden.has(n) ? 0 : s.values[at] || 0), 0))}</span>}
    </>
  );

  // a ring or pie has its legend beside it (with the values); several series have theirs in one line above the chart
  const LEGEND_LINE = 24;
  const READOUT_LINE = 22;
  const plot = (h, onReady) => {
    const above = !circular && legend.length > 0;
    return (
      <>
        <div className="ui-chartcard__stack">
          {above && <ChartLegend items={legend} hidden={hidden} onToggle={toggle} />}
          <div className="ui-chartcard__readout" aria-live="off">{readout}</div>
          <Chart type={type} labels={labels} series={series} links={links} format={format} max={max} stacked={stacked} hidden={hidden} tooltip={false} onActive={setPointed}
            height={h - READOUT_LINE - (above ? LEGEND_LINE : 0)} onReady={onReady} label={`${title}. ${typeof subtitle === "string" ? subtitle : ""}`} />
        </div>
        {circular && <ChartLegend vertical items={legend} hidden={hidden} onToggle={toggle} onPoint={point} />}
      </>
    );
  };
  const rows = labels.map((label, i) => ({ id: i, label, values: series.map((s) => s.values[i]) }));
  const columns = [
    { key: "label", header: labelHeader, wide: true, sortValue: (r) => r.label, render: (r) => r.label },
    ...series.map((s, n) => ({ key: `s${n}`, header: s.name, align: "right", nowrap: true, sortValue: (r) => r.values[n], render: (r) => write(r.values[n]) })),
  ];

  return (
    <Card className={cn("ui-chartcard", className)}
      title={<span className="ui-chartcard__clip" title={typeof title === "string" ? title : undefined}>{title}</span>}
      subtitle={subtitle && <span className="ui-chartcard__clip" title={typeof subtitle === "string" ? subtitle : undefined}>{subtitle}</span>}
      actions={<span className="ui-chartcard__tools" data-chart-keep>{actions}<IconButton icon={Maximize2} label="Open larger" disabled={none} onClick={() => setBig(true)} /><Menu icon={Download} label="Download" items={downloads} /></span>}>
      <div className="ui-chartcard__plot" style={{ height }}>
        {none ? <p className="ui-chartcard__empty">{empty}</p>
          : asTable ? <Table columns={columns} rows={rows} rowKey={(r) => r.id} maxHeight={height} />
            : plot(height, (chart) => { made.current = chart; })}
      </div>
      <div className="ui-chartcard__foot">
        <span className="ui-chartcard__count">{none ? "" : `${labels.length} ${labelHeader.toLowerCase()}${labels.length === 1 ? "" : /s$/.test(labelHeader) ? "es" : "s"}`}</span>
        <span data-chart-keep>
          <Segmented iconOnly label="Show as" value={asTable ? "table" : type} onChange={show}
            options={[...types, "table"].map((t) => ({ value: t, label: CHART_NAMES[t], icon: ICONS[t] }))} />
        </span>
      </div>
      {big && (
        <Modal title={title} subtitle={subtitle} size="xl" onClose={() => setBig(false)}>
          <div className="ui-chartcard__big" data-chart-keep>
            <div className="ui-chartcard__plot" style={{ height: 420 }}>{plot(420)}</div>
          </div>
        </Modal>
      )}
    </Card>
  );
}
