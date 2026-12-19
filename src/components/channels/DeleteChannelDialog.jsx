import { useState } from "react";
import { useDispatch } from "react-redux";
import { Trash2 } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import { deleteChannel } from "@/redux/channelSlice";

/** Asks before deleting a channel. Deleting only marks REELIX/channels/<id>/channel.json; its folder and logo stay. */
export default function DeleteChannelDialog({ channel, onClose }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setBusy(true); setError("");
    try { await dispatch(deleteChannel(channel.id)).unwrap(); onClose(); }
    catch (e) { setError(e.message || "Could not delete it."); setBusy(false); }
  };
  return (
    <Modal title="Delete this channel?" size="sm" onClose={() => !busy && onClose()}
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
      </>}>
      <p><strong>{channel.name}</strong></p>
      <p className="muted">It will no longer show in the app. Nothing is removed: its settings and logo stay in
        <span className="mono"> REELIX/channels/{channel.id}/</span>. To bring it back, take <span className="mono">deleted</span> out of its channel.json.</p>
      {error && <p className="channel-form__error">{error}</p>}
    </Modal>
  );
}
