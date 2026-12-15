import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCheck, Clapperboard, Clock, ExternalLink, Film, FolderX, Hammer, MousePointerClick, RefreshCw, RotateCcw, Smartphone, Star, TrendingUp, X } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Badge, Button, Card, ChartCard, ChartGroup, DatePicker, EmptyState, ScoreBadge, Segmented, Select, Skeleton, StatTile, Table } from "@/components/ui";
import { lookName } from "@/data/looks";
import { useAnalytics, useIdeas } from "@/hooks/useLibrary";
import { loadAnalytics, loadIdeas } from "@/redux/librarySlice";
import { formatOf, headline, hookChart, ideaChart, lookCountChart, lookScoreChart, lookTimeChart, looksWithTimes, makeTimeChart, perDayChart, problemChart, scoreChart, sizeChart, stepTimeChart, wordsChart } from "@/services/analyticsService";
import { formatBytes, formatDate, formatDuration, formatMinutes, formatScore, plural } from "@/utils/format";
import "./pages.css";

// Each width is what the column holds: its longest value or its name, whichever is wider. The title takes what is left.
const COLUMNS = [
  { key: "title", header: "Video", wide: true, sortValue: (v) => v.title, title: (v) => v.title, render: (v) => <strong>{v.title}</strong> },
  { key: "look", header: "Look", width: 88, nowrap: true, sortValue: (v) => lookName(v.look), render: (v) => <Badge tone="primary">{lookName(v.look)}</Badge> },
  { key: "length", header: "Length", width: 80, align: "right", sortValue: (v) => v.durationSec, render: (v) => formatDuration(v.durationSec) },
  { key: "first", header: "First review", width: 82, sortValue: (v) => v.firstScore, render: (v) => <ScoreBadge score={v.firstScore} /> },
  { key: "score", header: "After fixes", width: 94, sortValue: (v) => v.score, render: (v) => <ScoreBadge score={v.score} /> },
  { key: "problems", header: "P0 / P1 / P2", width: 102, nowrap: true, sortValue: (v) => v.fixes.P0 * 100 + v.fixes.P1 * 10 + v.fixes.P2, render: (v) => `${v.fixes.P0} / ${v.fixes.P1} / ${v.fixes.P2}` },
  { key: "make", header: "Time to make", width: 84, align: "right", nowrap: true, sortValue: (v) => v.makeMin, render: (v) => `${formatMinutes(v.makeMin)}${v.interrupted ? " *" : ""}` },
  { key: "shots", header: "Shots", width: 72, align: "right", sortValue: (v) => v.shots, render: (v) => v.shots },
  { key: "words", header: "Words", width: 76, align: "right", sortValue: (v) => v.words, render: (v) => v.words },
  { key: "sources", header: "Sources", width: 90, align: "right", sortValue: (v) => v.sources, render: (v) => v.sources },
  { key: "hook", header: "Hook", width: 68, align: "right", sortValue: (v) => v.hookScore, render: (v) => v.hookScore ?? "-" },
  { key: "size", header: "Size", width: 72, align: "right", nowrap: true, sortValue: (v) => v.bytes, render: (v) => formatBytes(v.bytes) },
  { key: "date", header: "Made", width: 94, nowrap: true, sortValue: (v) => v.date, render: (v) => formatDate(v.date) },
];
const count = (v) => String(v);
// the number with its unit, for the readout line above a chart
const unit = (word) => (v) => plural(v, word);

/** Numbers and charts about everything REELIX has made: quality, time, what the reviewer finds, and where the time goes. */
export default function Analytics() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: videos, stepNames, status, error } = useAnalytics();
  const ideas = useIdeas();
  const [pickedLook, setLook] = useState(null);
  const [params, setParams] = useSearchParams();
  const [lookFilter, setLookFilter] = useState("all");
  const [unticked, setUnticked] = useState([]); // ids switched off in the list; a new video starts ticked
  const [from, setFrom] = useState(""); // "yyyy-mm-dd", "" = no limit
  const [to, setTo] = useState("");
  const refresh = () => { dispatch(loadAnalytics()); dispatch(loadIdeas()); };

  if (status === "error") return <EmptyState icon={FolderX} title="Cannot read the REELIX folder" text={error} action={<Button variant="primary" icon={RefreshCw} onClick={refresh}>Try again</Button>} />;
  if (!videos.length) return status === "ready" ? <EmptyState icon={Clapperboard} title="No videos yet" text="Make a video and its numbers show up here." /> : <Skeleton height={360} radius="var(--radius-lg)" />;

  // Shorts and long videos are never mixed: one or the other (?show=), then a look and a date range, then the ticked ones
  const format = params.get("show") === "videos" ? "video" : "short";
  const noun = format === "video" ? "video" : "Short";
  const ofFormat = videos.filter((v) => formatOf(v) === format);
  const formatLooks = [...new Set(ofFormat.map((v) => v.look))];
  const lookOn = formatLooks.includes(lookFilter) ? lookFilter : "all";
  const days = new Set(ofFormat.map((v) => v.date));
  const inRange = (v) => (!from || (v.date || "") >= from) && (!to || (v.date || "") <= to);
  const listed = ofFormat.filter((v) => (lookOn === "all" || v.look === lookOn) && inRange(v));
  const shown = listed.filter((v) => !unticked.includes(v.id));
  const setFormat = (next) => { setParams(next === "video" ? { show: "videos" } : {}, { replace: true }); setLookFilter("all"); };
  const setTicked = (ids) => setUnticked((was) => [...was.filter((id) => !listed.some((v) => v.id === id)), ...listed.filter((v) => !ids.includes(v.id)).map((v) => v.id)]);
  const filtered = lookOn !== "all" || from || to || shown.length !== listed.length;
  const showAll = () => { setLookFilter("all"); setFrom(""); setTo(""); setUnticked([]); };

  const h = headline(shown);
  const looks = looksWithTimes(shown, format);
  const look = looks.includes(pickedLook) ? pickedLook : looks[0];
  const steps = stepTimeChart(shown, look, stepNames, format);
  const cleanNote = format === "video" ? "clean runs only (lengths differ)" : "30-second Shorts, clean runs only";

  // the line above the charts while a video (or a whole look, or a day) is picked
  const selection = (ids, clear) => {
    const one = ids.length === 1 ? videos.find((v) => v.id === ids[0]) : null;
    return (
      <>
        <Badge tone="primary">{one ? lookName(one.look) : plural(ids.length, "video")}</Badge>
        <strong className="grow analytics-picked">{one ? one.title : "lit up in every chart"}</strong>
        {one && <Button size="sm" icon={ExternalLink} to={`/library/${one.id}`}>Open video</Button>}
        <Button size="sm" variant="ghost" icon={X} onClick={clear}>Clear</Button>
      </>
    );
  };

  return (
    <>
      <PageHeader title="Analytics" subtitle="What the numbers say about everything REELIX has made on this Mac: quality, time and what the reviewer keeps finding."
        actions={<Button icon={RefreshCw} onClick={refresh}>Refresh</Button>} />

      <div className="analytics-filters" role="group" aria-label="Which videos the numbers are about">
        <Segmented label="Kind" value={format} onChange={setFormat} options={[
          { value: "short", label: `Shorts / Reels (${videos.filter((v) => formatOf(v) === "short").length})`, icon: Smartphone },
          { value: "video", label: `Videos (${videos.filter((v) => formatOf(v) === "video").length})`, icon: Film },
        ]} />
        <Select label="Look" value={lookOn} onChange={setLookFilter} options={[{ value: "all", label: "All looks" }, ...formatLooks.map((id) => ({ value: id, label: lookName(id) }))]} />
        <DatePicker label="From" value={from} onChange={setFrom} marked={days} />
        <DatePicker label="To" value={to} onChange={setTo} marked={days} />
        <Select multiple label={format === "video" ? "Videos" : "Shorts"} value={shown.map((v) => v.id)} onChange={setTicked}
          options={listed.map((v) => ({ value: v.id, label: v.title, hint: lookName(v.look) }))} />
        {filtered && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={showAll}>Show all</Button>}
        <span className="analytics-filters__count">Numbers below are for {shown.length} of {plural(ofFormat.length, noun)}</span>
      </div>

      {!shown.length ? (
        <EmptyState icon={Clapperboard} title={!ofFormat.length ? `No ${noun}s yet` : listed.length ? `No ${noun}s ticked` : `No ${noun}s in these dates`}
          text={!ofFormat.length ? `Make a ${noun} and its numbers show up here.` : listed.length ? "Tick at least one in the list above to see its numbers." : "Pick other dates, or press Show all."}
          action={ofFormat.length ? <Button variant="primary" icon={RotateCcw} onClick={showAll}>Show all</Button> : null} />
      ) : (
      <>
      <section className="analytics-tiles" aria-label="Headline numbers">
        <StatTile icon={Clapperboard} label={format === "video" ? "Finished videos" : "Finished Shorts"} value={h.finished} hint={`${h.total - h.finished} still being made`} />
        <StatTile icon={Star} label="Average score" value={formatScore(h.averageScore)} hint="after fixes, from the reviewer" />
        <StatTile icon={TrendingUp} label="Gained by fixes" value={h.gain == null ? "-" : `+${h.gain}`} hint={`points on average, over ${h.compared} videos`} />
        <StatTile icon={AlertTriangle} label="Problems found" value={h.problems} hint={`${h.fixes.P0} must fix, ${h.fixes.P1} should fix`} />
        <StatTile icon={Clock} label="Video made" value={formatDuration(h.seconds)} hint={`${h.words.toLocaleString("en-GB")} spoken words`} />
        <StatTile icon={Hammer} label="Time spent making" value={formatMinutes(h.makeMin)} hint="work time, pauses left out" />
      </section>

      {/* These charts are all about the same videos, so they sit together and light up together. */}
      <ChartGroup key={format} selection={selection}
        hint={<><MousePointerClick size={13} aria-hidden="true" /><span>Point at a bar or slice: the same video lights up in every chart. Click to keep it lit; click anywhere outside a chart to let go.</span></>}>
        <div className="analytics-charts">
          <ChartCard title="Review score" subtitle="Out of 10, before and after the fix step" labelHeader="Video" types={["bar", "line", "radar", "hbar"]} {...scoreChart(shown)} max={10} format={formatScore} />
          <ChartCard title="Problems found" subtitle="What the reviewer found in each video" labelHeader="Video" types={["bar", "hbar"]} stacked {...problemChart(shown)} format={count} detail={unit("problem")} />
          <ChartCard title="Time to make" subtitle="Work time; stops and waits left out" labelHeader="Video" types={["bar", "line", "area", "hbar"]} {...makeTimeChart(shown)} format={formatMinutes} />
          <ChartCard title="Hook score" subtitle="The writer's own score for the first line, out of 100" labelHeader="Video" types={["line", "bar", "radar"]} {...hookChart(shown)} max={100} format={count} detail={(v) => `${v} of 100`} />
          <ChartCard title="Script length" subtitle="Spoken words in each video" labelHeader="Video" types={["area", "bar", "line"]} {...wordsChart(shown)} format={count} detail={unit("word")} />
          <ChartCard title="File size" subtitle="Size of each final video" labelHeader="Video" types={["bar", "doughnut", "hbar"]} {...sizeChart(shown)} format={formatBytes} />
          <ChartCard title="Videos by look" subtitle="How many videos use each look" labelHeader="Look" types={["doughnut", "pie", "bar"]} {...lookCountChart(shown)} format={count} detail={unit(noun)} />
          <ChartCard title="Score by look" subtitle="Average after fixes, out of 10" labelHeader="Look" types={["bar", "radar", "hbar"]} {...lookScoreChart(shown)} max={10} format={formatScore} />
          <ChartCard title="Time by look" subtitle={`Average minutes, ${cleanNote}`} labelHeader="Look" types={["hbar", "bar", "pie"]} {...lookTimeChart(shown, format)} format={formatMinutes} empty="No uninterrupted run yet." />
          <ChartCard title="Made per day" subtitle="Videos started on each day" labelHeader="Day" types={["bar", "line", "area"]} {...perDayChart(shown)} format={count} detail={unit(noun)} />
          <ChartCard title="Where the time goes" subtitle={`Average minutes per step, ${plural(steps.runs, "clean run")}${format === "video" ? "" : " of 30 seconds"}`} labelHeader="Step" types={["doughnut", "hbar", "bar"]}
            labels={steps.labels} series={steps.series} format={formatMinutes} empty="No uninterrupted run for this look yet."
            actions={looks.length > 1 ? <Select label="Look" value={look} onChange={setLook} options={looks.map((id) => ({ value: id, label: lookName(id) }))} /> : null} />
          <ChartCard title="Ideas" subtitle="Saved ideas and how far each has come" labelHeader="Status" types={["pie", "doughnut", "bar"]} {...ideaChart(ideas.items)} format={count} detail={unit("idea")} empty="No saved ideas yet." />
        </div>
      </ChartGroup>

      <Card title="All the numbers" subtitle="Every chart above as a table, 10 rows at a time. Click a column name to sort all rows, a row to open the video. * = the run was stopped or left waiting, so its time is only the work part.">
        <Table fixed pageSize={10} pageSizes={[10, 25, 50]} noun={`${noun}s`} columns={COLUMNS} rows={shown} rowKey={(v) => v.id} onRowClick={(v) => navigate(`/library/${v.id}`)} />
      </Card>
      <p className="analytics-note"><CheckCheck size={12} aria-hidden="true" /> Times are worked out from when each step's log file was last written, so they are close, not exact.</p>
      </>
      )}
    </>
  );
}
