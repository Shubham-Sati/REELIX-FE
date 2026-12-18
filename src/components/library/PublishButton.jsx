import { useState } from "react";
import { useDispatch } from "react-redux";
import { CheckCircle2, Undo2, Upload } from "lucide-react";
import { Button, KeyValue, Modal, Select, TextField } from "@/components/ui";
import { setPublished } from "@/redux/librarySlice";
import { PLATFORMS, platformNames } from "@/data/publish";
import PublishedLink from "./PublishedLink";
import { formatDate } from "@/utils/format";

/**
 * "Mark as published" for one finished video (the video page). You click it after uploading: the mark is saved in the REELIX
 * database (not in the video folder), the video then shows as Published everywhere, so it is not uploaded twice.
 * On a published video the same button shows when it was published and lets you take the mark away (undo).
 */
export default function PublishButton({ video }) {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const [platforms, setPlatforms] = useState(["youtube"]);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pub = video.publish || {};
  const linkBad = link.trim() !== "" && !/^https?:\/\/\S+$/.test(link.trim());
  const save = async (published) => {
    setBusy(true); setError("");
    try { await dispatch(setPublished({ id: video.id, published, platforms, link: link.trim() })).unwrap(); setOpen(false); }
    catch (e) { setError(e.message || "Could not save it."); }
    finally { setBusy(false); }
  };
  if (video.status !== "finished") return null;
  return (
    <>
      {pub.published
        ? <Button variant="secondary" icon={CheckCircle2} title="Published: click to see or undo" onClick={() => setOpen(true)}>Published {formatDate((pub.at || "").slice(0, 10))}</Button>
        : <Button variant="primary" icon={Upload} title="Click after you uploaded it, so it is not uploaded twice" onClick={() => setOpen(true)}>Mark as published</Button>}
      {open && !pub.published && (
        <Modal title="Mark as published?" size="sm" onClose={() => !busy && setOpen(false)}
          footer={<>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="primary" icon={CheckCircle2} onClick={() => save(true)} disabled={busy || linkBad}>{busy ? "Saving…" : "Mark as published"}</Button>
          </>}>
          <p><strong>{video.title}</strong></p>
          <p className="muted">Do this after you uploaded it. The video then shows as Published, apart from the ones still to upload. Nothing is uploaded from here, and you can undo it.</p>
          <Select label="Where" multiple value={platforms} onChange={setPlatforms} options={PLATFORMS} />
          <TextField label="Link (optional)" value={link} onChange={setLink} placeholder="https://…" error={linkBad ? "A link starts with http:// or https://" : undefined} />
          {error && <p style={{ color: "var(--destructive)" }}>{error}</p>}
        </Modal>
      )}
      {open && pub.published && (
        <Modal title="This video is published" size="sm" onClose={() => !busy && setOpen(false)}
          footer={<>
            <Button variant="danger" icon={Undo2} onClick={() => save(false)} disabled={busy}>{busy ? "Saving…" : "Not published (undo)"}</Button>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Close</Button>
          </>}>
          <p><strong>{video.title}</strong></p>
          <KeyValue items={[["Marked on", formatDate((pub.at || "").slice(0, 10))], ["Where", platformNames(pub.platforms) || "not said"], ...(pub.link ? [["Link", <PublishedLink key="link" video={video} variant="ghost" /> || pub.link]] : [])]} />
          <p className="muted">Do not upload it again. Undo only takes the mark away here; it removes nothing from YouTube or any other site.</p>
          {error && <p style={{ color: "var(--destructive)" }}>{error}</p>}
        </Modal>
      )}
    </>
  );
}
