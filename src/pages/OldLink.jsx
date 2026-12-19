import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Skeleton } from "@/components/ui";
import { useVideos } from "@/hooks/useLibrary";
import { selectChannelId } from "@/redux/channelSlice";
import { CHANNEL_TABS } from "@/data/nav";
import { channelPath, videoPath } from "@/services/channelService";

/**
 * The addresses before channels had their own pages (19 Dec 2026) still work: /library?tab=..&create=.. and /analytics go to that tab
 * of the open channel, /library?tab=experiments to /experiments, and /library/:id to the video's page under its own channel.
 * Home's buttons and saved links use them.
 */
export default function OldLink() {
  const { id } = useParams();
  const { pathname, hash } = useLocation();
  const [params] = useSearchParams();
  const current = useSelector(selectChannelId);
  const videos = useVideos({ all: true });
  if (id) {   // a video: wait for the list to know its channel (an unknown id goes to the open channel; its page says not found)
    if (videos.status !== "ready" && !videos.items.length) return <Skeleton height={320} radius="var(--radius-lg)" />;
    const video = videos.items.find((v) => v.id === id) || { id, channel: current };
    const rest = new URLSearchParams(params).toString();
    return <Navigate replace to={videoPath(video, `${rest ? `?${rest}` : ""}${hash}`)} />;
  }
  const tab = pathname === "/analytics" ? "analytics" : params.get("tab");
  if (tab === "experiments") return <Navigate replace to="/experiments" />;
  const keep = new URLSearchParams(params);
  keep.delete("tab");
  const extra = keep.toString();
  return <Navigate replace to={channelPath(current, CHANNEL_TABS.includes(tab) ? tab : "shorts", extra ? `&${extra}` : "")} />;
}
