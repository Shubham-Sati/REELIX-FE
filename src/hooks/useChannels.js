import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadChannels, openChannel, selectChannelId, selectChannels, selectCurrentChannel } from "@/redux/channelSlice";

/** Every channel ({ items, status, error, current }), loaded fresh when the screen opens. */
export function useChannels() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadChannels()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectChannels);
}

/** The open channel (its settings fill in the Create dialog; Find ideas searches its niche). */
export const useCurrentChannel = () => useSelector(selectCurrentChannel);

/** A page whose address names a channel (/channels/:id, a video's page) makes it the open channel, so lists and Create follow it. */
export function useChannelFromUrl(id) {
  const dispatch = useDispatch();
  const current = useSelector(selectChannelId);
  const known = useSelector((s) => s.channels.items.some((c) => c.id === id));   // an unknown id is left alone (the page says so)
  useEffect(() => { if (id && known && id !== current) dispatch(openChannel(id)); }, [id, known, current, dispatch]);
}
