import { Plus, Settings2 } from "lucide-react";
import { Avatar, Menu } from "@/components/ui";
import { channelCounts } from "@/services/channelService";
import "./channels.css";

/** The open channel (logo + name) at the start of the top bar; a click lists every channel, "New channel" and "Manage channels". */
export default function ChannelSwitcher({ channels, current, onPick, onNew, onManage }) {
  const open = channels.find((c) => c.id === current) || channels[0];
  if (!open) return null;
  return (
    <Menu label="Switch channel" align="left" className="channel-switcher"
      trigger={<span className="channel-switcher__face"><Avatar src={open.logo} name={open.name} size="sm" /><span className="channel-switcher__name">{open.name}</span></span>}
      items={[
        ...channels.map((c) => ({ label: c.name, media: <Avatar src={c.logo} name={c.name} size="md" />, hint: channelCounts(c), checked: c.id === open.id, onSelect: () => onPick(c.id) })),
        { divider: true },
        { label: "New channel", icon: Plus, onSelect: onNew },
        { label: "Manage channels", icon: Settings2, onSelect: onManage },
      ]} />
  );
}
