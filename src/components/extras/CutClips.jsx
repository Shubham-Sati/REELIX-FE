import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Scissors, Search } from "lucide-react";
import { Button, KeyValue, Modal, Select, Spinner, TextField } from "@/components/ui";
import { fetchClipCheck } from "@/api/extras";
import { selectExtra, startExtra } from "@/redux/extrasSlice";
import { selectRun } from "@/redux/studioSlice";
import { formatDuration } from "@/utils/format";
import "./extras.css";

/**
 * "Cut clips" (major improvement 10): pick how many short vertical clips to cut from ONE video.
 * With `video` it is that video of ours (the video page). Without it, the dialog asks for a YouTube link (the Clips page).
 * The number is checked against the video's length before anything starts: a number the video cannot give cannot be started.
 */
export default function CutClips({ video, onClose }) {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const { job, action } = useSelector(selectExtra);
  const [link, setLink] = useState("");
  const [check, setCheck] = useState({ status: video ? "loading" : "idle", data: null, error: "" });
  const [count, setCount] = useState("3");
  const [frame, setFrame] = useState("fill");

  const ask = (query) => {
    setCheck({ status: "loading", data: null, error: "" });
    fetchClipCheck(query).then((data) => { setCheck({ status: "ready", data, error: "" }); if (data.ok) setCount(String(Math.min(3, data.max))); })
      .catch((e) => setCheck({ status: "error", data: null, error: e.message }));
  };
  useEffect(() => { if (video) ask({ video: video.id }); }, [video?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const info = check.data;
  const n = Number(count);
  const countBad = info?.ok && (!/^\d+$/.test(count.trim()) || n < 1 || n > info.max);
  const wide = info && info.width && info.height ? info.width / info.height > 0.6 : false;
  const busy = job.state === "running" ? "Another job is still running." : run.state === "running" ? "A video is being made. Cut clips when it has finished." : "";
  const canStart = info?.ok && !countBad && !busy && action.status !== "working";
  const start = () => dispatch(startExtra({ kind: "clips", ...(video ? { video: video.id } : { url: info.url }), count: n, frame: wide ? frame : "fill", title: info.title }))
    .unwrap().then(onClose).catch(() => {});

  return (
    <Modal title="Cut clips" size="sm" onClose={onClose}
      subtitle={video ? "Claude picks the best moments of this video; each is cut as a vertical clip." : "Paste a YouTube link. Claude picks its best moments; each is cut as a vertical clip."}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Scissors} disabled={!canStart} onClick={start}>{canStart ? `Cut ${n} clip${n > 1 ? "s" : ""}` : "Cut clips"}</Button>
        </>
      )}>
      <div className="stack">
        {!video && (
          <>
            <TextField label="YouTube link" value={link} onChange={(v) => { setLink(v); if (check.status !== "idle") setCheck({ status: "idle", data: null, error: "" }); }}
              placeholder="https://www.youtube.com/watch?v=…" hint="A video, Shorts or youtu.be link." />
            <span><Button icon={check.status === "loading" ? Spinner : Search} disabled={!link.trim() || check.status === "loading"} onClick={() => ask({ url: link.trim() })}>Check this link</Button></span>
          </>
        )}
        {check.status === "loading" && video && <p className="muted">Checking the video…</p>}
        {check.error && <p className="extra-error">{check.error}</p>}
        {info && (
          <KeyValue items={[["Video", info.title], ...(info.channel ? [["Channel", info.channel]] : []), ["Length", formatDuration(info.durationSec)], ["Clips it can give", info.ok ? `1 to ${info.max}` : "none"]]} />
        )}
        {info && !info.ok && <p className="extra-error">{info.message}</p>}
        {info?.ok && (
          <>
            <TextField label="How many clips" value={count} onChange={setCount} inputMode="numeric" maxLength={2}
              error={countBad ? `Enter a whole number from 1 to ${info.max}. This video is ${formatDuration(info.durationSec)} long.` : undefined}
              hint={`From 1 to ${info.max}. Each clip is 15 to 60 seconds.`} />
            {wide && <Select label="Picture" value={frame} onChange={setFrame} options={Object.entries(info.frames).map(([value, label]) => ({ value, label }))} />}
            <p className="muted">Uses a little Claude usage. {video ? "About 1 to 3 minutes." : "A link is downloaded and listened to first: about 1 minute per 10 minutes of video, then the cutting."}</p>
            {!video && <p className="muted">Clips of someone else&apos;s video are for study, or with the owner&apos;s permission. Uploading them as your own is reused content and may not be monetized.</p>}
          </>
        )}
        {busy && <p className="muted">{busy}</p>}
        {action.error && <p className="extra-error">{action.error}</p>}
      </div>
    </Modal>
  );
}
