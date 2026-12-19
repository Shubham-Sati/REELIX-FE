import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { fetchChannels, postDeleteChannel, postSaveChannel } from "@/api/channels";
import readFiles from "@/utils/readFiles";

// Channels (major improvement 2, 19 Dec 2026): the list, and which channel is open. The open channel decides which Shorts,
// videos, ideas, clips and analytics the app shows (selectors in librarySlice and extrasSlice). It is kept in this browser.
export const CHANNEL_KEY = "fe-reelix.channel";
const stored = () => { try { return localStorage.getItem(CHANNEL_KEY) || "default"; } catch { return "default"; } };

export const loadChannels = createAsyncThunk("channels/load", (_, { signal }) => fetchChannels({ signal }));
/** { id (none = new), channel: {...}, logo: undefined | null | File }: a File is sent as base64. Reloads the list after. */
export const saveChannel = createAsyncThunk("channels/save", async ({ id, channel, logo }, { dispatch }) => {
  const data = logo instanceof File ? (await readFiles([logo]))[0].data : logo;
  const saved = await postSaveChannel(id, channel, data);
  dispatch(loadChannels());
  return saved;
});
export const deleteChannel = createAsyncThunk("channels/delete", async (id, { dispatch }) => { const out = await postDeleteChannel(id); dispatch(loadChannels()); return out; });
/** Open a channel: the whole app switches to it, and this browser remembers it. */
export const openChannel = (id) => (dispatch) => {
  try { localStorage.setItem(CHANNEL_KEY, id); } catch { /* still works for this visit */ }
  dispatch(channelSlice.actions.setCurrent(id));
};

const channelSlice = createSlice({
  name: "channels",
  initialState: { items: [], status: "idle", error: null, current: stored(), save: { status: "idle", error: null } },
  reducers: {
    setCurrent(state, { payload }) { state.current = payload; },
    clearSaveError(state) { state.save = { status: "idle", error: null }; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadChannels.pending, (state) => { state.status = state.items.length ? "ready" : "loading"; state.error = null; })
      .addCase(loadChannels.fulfilled, (state, { payload }) => {
        state.status = "ready"; state.items = payload;
        if (!payload.some((c) => c.id === state.current)) state.current = "default";   // deleted (or never there): back to Default
      })
      .addCase(loadChannels.rejected, (state, { meta, error }) => { if (meta.aborted) return; state.status = "error"; state.error = error.message; });
    for (const thunk of [saveChannel, deleteChannel]) {
      builder
        .addCase(thunk.pending, (state) => { state.save = { status: "loading", error: null }; })
        .addCase(thunk.fulfilled, (state) => { state.save = { status: "idle", error: null }; })
        .addCase(thunk.rejected, (state, { error }) => { state.save = { status: "error", error: error.message }; });
    }
  },
});

export const { clearSaveError } = channelSlice.actions;
export default channelSlice.reducer;

export const selectChannels = (state) => state.channels;
export const selectChannelId = (state) => state.channels.current;
export const selectChannelSave = (state) => state.channels.save;
/** The open channel. Before the list has loaded (or with no REELIX channels): a plain Default. */
export const selectCurrentChannel = createSelector([(s) => s.channels.items, selectChannelId],
  (items, id) => items.find((c) => c.id === id) || items.find((c) => c.isDefault) || { id: "default", name: "Default", isDefault: true, logo: null, counts: {} });
