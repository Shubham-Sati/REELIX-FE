import { useState } from "react";
import { useDispatch } from "react-redux";
import { Clock, Film, Link2, Scissors, SearchX } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button, EmptyState, SearchInput, Segmented, Skeleton, StatTile } from "@/components/ui";
import CutClips from "@/components/extras/CutClips";
import ClipSet from "@/components/extras/ClipSet";
import ExtraStatus from "@/components/extras/ExtraStatus";
import { useClips, useExtra } from "@/hooks/useExtras";
import { loadClips } from "@/redux/extrasSlice";
import { formatDuration } from "@/utils/format";
import "@/components/extras/extras.css";
import "./pages.css";

const FROM = [{ value: "all", label: "All" }, { value: "local", label: "Your videos" }, { value: "youtube", label: "YouTube links" }];

/** Clips (major improvement 10): every clip cut so far, from our own videos and from YouTube links, and "cut from a link". */
export default function Clips() {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("all");
  const [query, setQuery] = useState("");
  const extra = useExtra((job) => { if (job.kind === "clips") dispatch(loadClips()); });
  const { items, status, error } = useClips();
  const sets = items.filter((s) => s.clips.length || s.state === "failed");
  const all = sets.flatMap((s) => s.clips);
  const count = (type) => sets.filter((s) => s.source?.type === type).reduce((n, s) => n + s.clips.length, 0);
  const q = query.trim().toLowerCase();
  // a search matches the source's name or channel (the whole set shows), or single clips by their title and words
  const shown = sets.filter((s) => from === "all" || s.source?.type === from).map((s) => {
    if (!q || `${s.source?.title} ${s.source?.channel || ""}`.toLowerCase().includes(q)) return s;
    return { ...s, clips: s.clips.filter((c) => `${c.title} ${c.text || ""}`.toLowerCase().includes(q)) };
  }).filter((s) => !q || s.clips.length);
  const cutButton = <Button variant="primary" icon={Link2} onClick={() => setOpen(true)}>Cut clips from a YouTube link</Button>;
  return (
    <>
      <PageHeader title="Clips" subtitle="Short vertical clips cut from a longer video. For one of your own videos, open it and press Cut clips." actions={cutButton} />
      <div className="stack">
        <ExtraStatus extra={extra} show={(job) => job.kind === "clips"} />
        {status === "loading" && <Skeleton height={320} radius="var(--radius-lg)" />}
        {status === "error" && <EmptyState icon={Scissors} title="Could not read the clips" text={error} />}
        {status === "ready" && !sets.length && <EmptyState icon={Scissors} title="No clips yet" text="Paste a YouTube link here, or open one of your videos and press Cut clips." action={cutButton} />}
        {sets.length > 0 && (
          <>
            <section className="clips-tiles" aria-label="Clip totals">
              <StatTile icon={Scissors} label="Clips" value={all.length} hint={`from ${sets.length} video${sets.length === 1 ? "" : "s"}`} />
              <StatTile icon={Film} label="From your videos" value={count("local")} hint="yours to upload" />
              <StatTile icon={Link2} label="From YouTube links" value={count("youtube")} hint="check who owns them" />
              <StatTile icon={Clock} label="Total length" value={formatDuration(all.reduce((n, c) => n + c.seconds, 0))} hint="of clips" />
            </section>
            <div className="clips-bar">
              <Segmented label="Where the clips come from" options={FROM} value={from} onChange={setFrom} />
              <SearchInput value={query} onChange={setQuery} placeholder="Search clips" />
            </div>
            {shown.length ? shown.map((s) => <ClipSet key={s.id} set={s} />)
              : <EmptyState icon={SearchX} title="No clips match" text="Try another word, or show all clips." action={<Button onClick={() => { setFrom("all"); setQuery(""); }}>Show all</Button>} />}
          </>
        )}
      </div>
      {open && <CutClips onClose={() => setOpen(false)} />}
    </>
  );
}
