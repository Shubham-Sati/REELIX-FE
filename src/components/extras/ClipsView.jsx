import { useState } from "react";
import { useDispatch } from "react-redux";
import { Clock, Film, Scissors, SearchX } from "lucide-react";
import { Button, EmptyState, SearchInput, Skeleton, StatTile } from "@/components/ui";
import ClipSet from "./ClipSet";
import ExtraStatus from "./ExtraStatus";
import { useClips, useExtra } from "@/hooks/useExtras";
import { loadClips } from "@/redux/extrasSlice";
import { formatDuration } from "@/utils/format";
import "./extras.css";

/**
 * A list of clip sets with totals and a search (19 Dec 2026). `source` "youtube" = the sets cut from YouTube links (the Clips page);
 * "local" = the sets cut from this channel's own videos (`channelId`; a channel's Clips tab). `empty` = what to show with none.
 */
export default function ClipsView({ source, channelId = null, empty }) {
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const extra = useExtra((job) => { if (job.kind === "clips") dispatch(loadClips()); });
  const { items, status, error } = useClips({ all: true });
  const sets = items.filter((s) => (s.clips.length || s.state === "failed") && s.source?.type === source && (source !== "local" || s.channelId === channelId));
  const all = sets.flatMap((s) => s.clips);
  const q = query.trim().toLowerCase();
  // a search matches the source's name or channel (the whole set shows), or single clips by their title and words
  const shown = sets.map((s) => {
    if (!q || `${s.source?.title} ${s.source?.channel || ""}`.toLowerCase().includes(q)) return s;
    return { ...s, clips: s.clips.filter((c) => `${c.title} ${c.text || ""}`.toLowerCase().includes(q)) };
  }).filter((s) => !q || s.clips.length);
  return (
    <div className="stack">
      <ExtraStatus extra={extra} show={(job) => job.kind === "clips"} />
      {status === "loading" && <Skeleton height={320} radius="var(--radius-lg)" />}
      {status === "error" && <EmptyState icon={Scissors} title="Could not read the clips" text={error} />}
      {status === "ready" && !sets.length && empty}
      {sets.length > 0 && (
        <>
          <section className="clips-tiles" aria-label="Clip totals">
            <StatTile icon={Scissors} label="Clips" value={all.length} hint={`from ${sets.length} video${sets.length === 1 ? "" : "s"}`} />
            <StatTile icon={Film} label={source === "local" ? "Videos with clips" : "Links cut"} value={sets.length} hint={source === "local" ? "yours to upload" : "check who owns them"} />
            <StatTile icon={Clock} label="Total length" value={formatDuration(all.reduce((n, c) => n + c.seconds, 0))} hint="of clips" />
          </section>
          <div className="clips-bar"><SearchInput value={query} onChange={setQuery} placeholder="Search clips" /></div>
          {shown.length ? shown.map((s) => <ClipSet key={s.id} set={s} />)
            : <EmptyState icon={SearchX} title="No clips match" text="Try another word." action={<Button onClick={() => setQuery("")}>Show all</Button>} />}
        </>
      )}
    </div>
  );
}
