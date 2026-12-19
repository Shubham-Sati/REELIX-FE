import { Check, Pencil, Trash2 } from "lucide-react";
import { Avatar, Badge, Button, Card, IconButton, KeyValue } from "@/components/ui";
import { LANGUAGES, channelCounts, channelPath } from "@/services/channelService";
import "./channels.css";

/** One channel on the Channels page: logo, name, niche, its main settings, how much it holds, and Open (its page) / Edit / Delete. */
export default function ChannelCard({ channel: c, open, labels = {}, onEdit, onDelete }) {
  const why = c.isDefault ? "The Default channel cannot be deleted" : c.counts?.total ? "A channel with videos cannot be deleted" : "Delete this channel";
  return (
    <Card className={open ? "channel-card is-open" : "channel-card"}
      title={<span className="channel-card__title"><Avatar src={c.logo} name={c.name} size="lg" /><span className="channel-card__name"><strong>{c.name}</strong><span className="muted">{c.niche || "No niche written yet"}</span></span></span>}
      actions={<>
        <IconButton icon={Pencil} label="Edit channel" onClick={() => onEdit(c)} />
        <IconButton icon={Trash2} label={why} disabled={c.isDefault || c.counts?.total > 0} onClick={() => onDelete(c)} />
      </>}>
      <div className="channel-card__badges">
        <Badge>{LANGUAGES.find((l) => l.value === c.language)?.label || "English"}</Badge>
        {c.isDefault && <Badge>Test channel: any look and voice</Badge>}
      </div>
      <KeyValue items={[
        ["Tone", c.tone || "From REELIX/config/voice.md"],   // an empty tone = the script writer uses config/voice.md
        ["Look", labels.looks?.[c.look] || c.look || "Pick when creating"],
        ["Voice", labels.voices?.[c.voice] || c.voice || "Pick when creating"],
        ["Music", labels.moods?.[c.musicMood] || "Fits each story"],
      ]} />
      <div className="channel-card__foot">
        <span className="muted">{channelCounts(c)}</span>
        <span className="row-wrap">
          {open && <Badge tone="primary" icon={Check}>Open now</Badge>}
          <Button size="sm" variant={open ? "secondary" : "primary"} to={channelPath(c.id)}>Open</Button>
        </span>
      </div>
    </Card>
  );
}
