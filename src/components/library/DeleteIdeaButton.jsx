import { useState } from "react";
import { useDispatch } from "react-redux";
import { Trash2 } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import { deleteIdea } from "@/redux/librarySlice";

/**
 * Delete button on an idea card. It asks first. Deleting only hides the idea in this app: REELIX adds its name to
 * ideas/deleted.json, and the idea stays in its list file.
 */
export default function DeleteIdeaButton({ idea }) {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setBusy(true); setError("");
    try { await dispatch(deleteIdea(idea.name)).unwrap(); }   // the card leaves the list, and this dialog with it
    catch (e) { setError(e.message || "Could not delete it."); setBusy(false); }
  };
  return (
    <>
      <Button size="sm" icon={Trash2} className="delete-video-btn" title="Delete this idea" onClick={() => setOpen(true)}>Delete</Button>
      {open && (
        <Modal title="Delete this idea?" size="sm" onClose={() => !busy && setOpen(false)}
          footer={<>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
          </>}>
          <p><strong>{idea.title}</strong></p>
          <p className="muted">It will no longer show in the app. Nothing is removed: the idea stays in <span className="mono">ideas/{idea.file}</span>.
            To show it again, take its name out of <span className="mono">ideas/deleted.json</span>.</p>
          {error && <p style={{ color: "var(--destructive)" }}>{error}</p>}
        </Modal>
      )}
    </>
  );
}
