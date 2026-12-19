import { useState } from "react";
import { Download, ExternalLink, Film, Play } from "lucide-react";
import { Badge, Button, Card, CopyButton, KeyValue, Modal, Thumb, VideoPlayer } from "@/components/ui";
import { formatDate, formatDuration } from "@/utils/format";
import "./extras.css";
import { videoPath } from "@/services/channelService";

/** One clip, large: the player on the left; its facts, the text to copy and the downloads on the right. */
function ClipDialog({ set, clip, onClose }) {
  const text = [clip.description, clip.tags].filter(Boolean).join("\n\n");
  return (
    <Modal title={clip.title} subtitle={`Clip ${clip.n} of ${set.clips.length} · ${set.source?.title || ""}`} size="lg" onClose={onClose}
      footer={(
        <>
          {clip.subtitlesUrl && <Button icon={Download} href={clip.subtitlesUrl} download={`${set.id}-clip-${clip.n}.srt`}>Subtitles (.srt)</Button>}
          <Button variant="primary" icon={Download} href={clip.url} download={`${set.id}-clip-${clip.n}.mp4`}>Download the clip</Button>
        </>
      )}>
      <div className="clip-view">
        <VideoPlayer src={clip.url} poster={clip.posterUrl} ratio="9 / 16" autoPlay />
        <div className="stack">
          <KeyValue items={[["Length", formatDuration(clip.seconds)], ["Starts at", formatDuration(clip.start)], ...(clip.score != null ? [["Hook", `${clip.score} of 10`]] : []), ...(clip.why ? [["Why this moment", clip.why]] : [])]} />
          {clip.hook && <p className="clip-view__hook">“{clip.hook.replace(/^["“]|["”]$/g, "")}”</p>}
          <section className="clip-view__field">
            <div className="clip-view__head"><span className="muted">Title</span><CopyButton text={clip.title} variant="secondary">Copy</CopyButton></div>
            <p>{clip.title}</p>
          </section>
          {text && (
            <section className="clip-view__field">
              <div className="clip-view__head"><span className="muted">Description and tags</span><CopyButton text={text} variant="secondary">Copy</CopyButton></div>
              <p className="clip-view__text">{text}</p>
            </section>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** One clips job: where the clips came from, and its clips as small tiles (click one to watch it and copy its text).
 *  `showSource` adds the source's name and the link back to it (the Clips page); a video's own Clips tab leaves it out. */
export default function ClipSet({ set, showSource = true }) {
  const [open, setOpen] = useState(null);
  const s = set.source || {};
  const made = formatDate((set.startedAt || "").slice(0, 10));
  const howMany = `${set.clips.length} clip${set.clips.length === 1 ? "" : "s"}`;
  const total = formatDuration(set.clips.reduce((n, c) => n + c.seconds, 0));
  const clip = open != null ? set.clips.find((c) => c.n === open) : null;
  return (
    <Card title={showSource ? s.title : `${howMany}, cut ${made}`}
      subtitle={[showSource && howMany, `${total} in all`, showSource && made, set.frame === "fit" ? "whole picture" : null].filter(Boolean).join(" · ")}
      actions={(
        <span className="row-wrap">
          {set.state === "failed" && <Badge tone="danger">Failed</Badge>}
          {set.state === "running" && <Badge>Being cut</Badge>}
          {showSource && <Badge tone={s.type === "local" ? "primary" : "neutral"}>{s.type === "local" ? "Your video" : `YouTube${s.channel ? ` · ${s.channel}` : ""}`}</Badge>}
          {showSource && s.type === "local" && <Button size="sm" icon={Film} to={videoPath({ id: s.videoId, channel: set.channelId }, "?tab=clips")}>Open the video</Button>}
          {showSource && s.type === "youtube" && <Button size="sm" icon={ExternalLink} href={s.url} target="_blank" rel="noreferrer">On YouTube</Button>}
        </span>
      )}>
      <div className="stack">
        {set.note && <p className="muted">{set.note}</p>}
        {set.state === "failed" && <p className="extra-error">{set.message}</p>}
        <div className="clip-grid">
          {set.clips.map((c) => (
            <article key={c.n} className="clip">
              <Thumb src={c.posterUrl} alt={c.title} ratio="9 / 16" mark={<><Play size={10} aria-hidden="true" /> {formatDuration(c.seconds)}</>} onOpen={() => setOpen(c.n)} className="clip__thumb" />
              <span className="clip__title" title={c.title}>{c.title}</span>
              <span className="muted clip__meta num">from {formatDuration(c.start)}{c.score != null ? ` · hook ${c.score}/10` : ""}</span>
            </article>
          ))}
        </div>
      </div>
      {clip && <ClipDialog set={set} clip={clip} onClose={() => setOpen(null)} />}
    </Card>
  );
}
