import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { fetchClips, fetchExtra, postClearExtra, postStartExtra, postStopExtra } from "@/api/extras";
import { clipsInChannel } from "@/services/channelService";

// Extra jobs on a finished video: thumbnail choices, the Hindi version, clips (one at a time), and the list of all clips made.
export const loadExtra = createAsyncThunk("extras/load", (_, { signal }) => fetchExtra({ signal }));
export const startExtra = createAsyncThunk("extras/start", (body) => postStartExtra(body));
export const stopExtra = createAsyncThunk("extras/stop", () => postStopExtra());
export const clearExtra = createAsyncThunk("extras/clear", () => postClearExtra());
export const loadClips = createAsyncThunk("extras/loadClips", (_, { signal }) => fetchClips({ signal }));

const slice = createSlice({
  name: "extras",
  initialState: {
    job: { state: "idle" },                       // what the running (or last) job is doing
    action: { status: "idle", error: null },      // the last start / stop / clear
    clips: { items: [], status: "idle", error: null },
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadExtra.fulfilled, (state, { payload }) => { state.job = payload; });
    for (const thunk of [startExtra, stopExtra, clearExtra]) {
      builder
        .addCase(thunk.pending, (state) => { state.action = { status: "working", error: null }; })
        .addCase(thunk.fulfilled, (state, { payload }) => { state.job = payload; state.action = { status: "idle", error: null }; })
        .addCase(thunk.rejected, (state, { error }) => { state.action = { status: "idle", error: error.message }; });
    }
    builder
      .addCase(loadClips.pending, (state) => { if (state.clips.status === "idle") state.clips.status = "loading"; })
      .addCase(loadClips.fulfilled, (state, { payload }) => { state.clips = { items: payload, status: "ready", error: null }; })
      .addCase(loadClips.rejected, (state, { error, meta }) => { if (!meta.aborted) state.clips = { ...state.clips, status: "error", error: error.message }; });
  },
});

export const selectExtra = (state) => state.extras;
/** Clip sets of the open channel (sets cut from YouTube links show in every channel). */
export const selectClips = createSelector([(s) => s.extras.clips, (s) => s.channels.current], (slot, id) => ({ ...slot, items: clipsInChannel(slot.items, id) }));
export const selectAllClips = (state) => state.extras.clips;
export default slice.reducer;
