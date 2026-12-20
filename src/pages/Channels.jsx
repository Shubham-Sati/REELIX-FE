import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import PageHeader from "@/components/layout/PageHeader";
import ChannelCard from "@/components/channels/ChannelCard";
import ChannelForm from "@/components/channels/ChannelForm";
import DeleteChannelDialog from "@/components/channels/DeleteChannelDialog";
import { useChannels } from "@/hooks/useChannels";
import { useCreateOptions } from "@/hooks/useStudio";
import { clearSaveError, saveChannel, selectChannelSave } from "@/redux/channelSlice";
import { channelPath } from "@/services/channelService";

/**
 * Channels (/channels): every channel as a card; a click on a card opens its page, New channel, Edit and Delete open their dialogs.
 * `?new=1` opens the form for a new channel, `?edit=<id>` for that channel (the Edit button on a channel's page).
 */
export default function Channels() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, status, error, current } = useChannels();
  const options = useCreateOptions().data;
  const save = useSelector(selectChannelSave);
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(null);   // null | "new" | the channel being edited
  const [deleting, setDeleting] = useState(null);
  const labels = useMemo(() => ({
    looks: Object.fromEntries((options?.styles || []).flatMap((s) => s.dims.flatMap((d) => d.looks)).map((l) => [l.id, l.label])),
    voices: Object.fromEntries((options?.voices || []).map((x) => [x.id, x.label])),
    moods: Object.fromEntries((options?.musicMoods || []).map((m) => [m.id, m.label])),
  }), [options]);

  useEffect(() => {   // the switcher's "New channel" comes here with ?new=1
    if (params.get("new")) { setEditing("new"); setParams({}, { replace: true }); }
    const edit = params.get("edit") && items.find((c) => c.id === params.get("edit"));
    if (edit) { setEditing(edit); setParams({}, { replace: true }); }
  }, [params, setParams, items]);

  const close = () => { setEditing(null); dispatch(clearSaveError()); };
  const onSave = async (values, logo) => {
    try {
      const saved = await dispatch(saveChannel({ id: editing === "new" ? null : editing.id, channel: values, logo })).unwrap();
      if (editing === "new") navigate(channelPath(saved.id));   // a new channel opens at once
      close();
    } catch { /* the form shows save.error */ }
  };

  return (
    <>
      <PageHeader title="Channels" subtitle="Each channel keeps its own style and logo. Click one to see its Shorts, videos, ideas, analytics and clips."
        actions={<Button variant="primary" icon={Plus} onClick={() => setEditing("new")}>New channel</Button>} />
      {status === "error" && <EmptyState title="Could not load the channels" text={error} />}
      {status === "loading" && !items.length && <div className="channel-grid">{[0, 1].map((i) => <Skeleton key={i} height={220} />)}</div>}
      {items.length > 0 && (
        <div className="channel-grid">
          {items.map((c) => <ChannelCard key={c.id} channel={c} open={c.id === current} labels={labels}
            onEdit={() => setEditing(c)} onDelete={() => setDeleting(c)} />)}
        </div>
      )}
      {editing && options && <ChannelForm channel={editing === "new" ? null : editing} options={options} saving={save.status === "loading"} error={save.error || ""} onSave={onSave} onClose={close} />}
      {deleting && <DeleteChannelDialog channel={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
