import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Download, Images, Languages } from "lucide-react";
import { Button, Card, Thumb, VideoPlayer } from "@/components/ui";
import { postUseThumbnail } from "@/api/extras";
import { selectExtra, startExtra } from "@/redux/extrasSlice";
import { loadVideo } from "@/redux/librarySlice";
import { selectRun } from "@/redux/studioSlice";
import "./extras.css";

/**
 * The Upload tab's extras for a finished video (major improvements 8 and 9):
 *  - Thumbnail choices: the 3 best frames of the video with the same headline; "Use this" makes one the thumbnail (the original is kept).
 *  - Hindi version: the same picture with a spoken Hindi voice (final.hi.mp4).
 * Both are made by REELIX commands started from here; the page reads the new files when the job ends.
 */
export default function UploadKit({ video }) {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const { job, action } = useSelector(selectExtra);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";
  const blocked = job.state === "running" || run.state === "running" || action.status === "working";
  const why = job.state === "running" ? "Another job is still running" : run.state === "running" ? "A video is being made" : undefined;
  const start = (kind) => { setError(""); dispatch(startExtra({ kind, video: video.id, title: video.title })).unwrap().catch((e) => setError(e.message)); };
  const use = async (n) => {
    setBusy(true); setError("");
    try { await postUseThumbnail(video.id, n); await dispatch(loadVideo(video.id)); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const t = video.kit?.thumbs;
  const dub = video.kit?.dubs?.[0];
  const choices = t ? [{ n: 0, url: t.original, name: "Original" }, ...t.options.map((o) => ({ ...o, name: `Choice ${o.n}` }))].filter((c) => c.url) : [];
  return (
    <>
      <Card title="Thumbnail choices" subtitle={t ? `The ${t.options.length} best of ${t.framesLooked} frames, with the headline "${t.headline}". The original is kept.` : "Pick the 3 best frames of the video (sharp, colourful, clear) and put the headline on each. Offline, about 15 seconds. Also adds hashtags and chapters to the upload text."}
        actions={<Button size="sm" icon={Images} disabled={blocked} title={why} onClick={() => start("thumbs")}>{t ? "Make again" : "Make 3 choices"}</Button>}>
        {t && (
          <div className="thumb-choices">
            {choices.map((c) => (
              <div key={c.n} className="thumb-choice">
                <Thumb src={c.url} alt={c.name} ratio={ratio} selected={t.used === c.n} />
                <Button size="sm" variant={t.used === c.n ? "secondary" : "primary"} disabled={busy || t.used === c.n} onClick={() => use(c.n)}>{t.used === c.n ? `${c.name}: in use` : `Use ${c.name.toLowerCase()}`}</Button>
              </div>
            ))}
          </div>
        )}
        {error && <p className="extra-error">{error}</p>}
      </Card>
      <Card title="Hindi version (spoken)" subtitle={dub ? `final.hi.mp4: the same picture with a Hindi voice. ${dub.lines} lines, ${dub.fasterLines} spoken a little faster to fit${dub.worstOverSec >= 0.3 ? `, ${dub.overLines} run up to ${dub.worstOverSec} s into the next line` : ""}.` : "The same picture with a spoken Hindi voice (Claude translates, Kokoro speaks, the music and sounds stay). Nothing is rendered again: about 2 minutes."}
        actions={(
          <span className="row-wrap">
            {dub && <Button size="sm" icon={Download} href={dub.url} download={`${video.id}.hi.mp4`}>Download</Button>}
            <Button size="sm" icon={Languages} disabled={blocked} title={why} onClick={() => start("dub")}>{dub ? "Make again" : "Make the Hindi version"}</Button>
          </span>
        )}>
        {dub && (
          <div className={ratio === "9 / 16" ? "dub" : "dub dub--wide"}>
            <VideoPlayer src={dub.url} poster={video.thumbnail} ratio={ratio} preload="none" />
            <p className="muted">Upload it as its own video with the Hindi title, description and tags below, or add it as a second audio track of the English video in YouTube Studio (Languages), where your channel has that feature.</p>
          </div>
        )}
      </Card>
    </>
  );
}
