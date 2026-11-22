import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Trash2 } from "lucide-react";
import { Button, IconButton, Modal } from "@/components/ui";
import { deleteVideo } from "@/redux/librarySlice";
import { selectRun } from "@/redux/studioSlice";

/**
 * Delete button for one video (on its card and in the table). It asks first. Deleting only hides the video in this app:
 * REELIX writes deleted.json in the video's folder, and the folder with every file stays in REELIX/videos.
 * Clicks are kept inside (the card is a link and table rows open the video), also clicks in the dialog (a portal still bubbles in React).
 */
export default function DeleteVideoButton({ video, className, text = false, onDeleted }) {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const making = run.state === "running" && run.id === video.id;
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  const confirm = async () => {
    setBusy(true); setError("");
    try { await dispatch(deleteVideo(video.id)).unwrap(); setOpen(false); onDeleted?.(); }
    catch (e) { setError(e.message || "Could not delete it."); }
    finally { setBusy(false); }
  };
  return (
    <span className={className} onClick={stop} onKeyDown={(e) => e.stopPropagation()}>
      {text   // the video page: a red "Delete" button; cards and table rows: a small button with a red bin
        ? <Button variant="danger" size="sm" className="delete-video-btn--page" icon={Trash2} disabled={making} title={making ? "Being made now: stop it first to delete it" : "Delete this video"} onClick={() => setOpen(true)}>Delete</Button>
        : <IconButton icon={Trash2} size="sm" variant="secondary" className="delete-video-btn" label={making ? "Being made now: stop it first to delete it" : "Delete this video"}
            disabled={making} onClick={() => setOpen(true)} />}
      {open && (
        <Modal title="Delete this video?" size="sm" onClose={() => !busy && setOpen(false)}
          footer={<>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
          </>}>
          <p><strong>{video.title}</strong></p>
          <p className="muted">It will no longer show in the app. Nothing is removed: the folder <span className="mono">videos/{video.id}</span> stays
            in REELIX with every file. To show it again, delete <span className="mono">deleted.json</span> in that folder.</p>
          {error && <p style={{ color: "var(--destructive)" }}>{error}</p>}
        </Modal>
      )}
    </span>
  );
}
