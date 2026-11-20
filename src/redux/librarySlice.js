import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { fetchVideo, fetchVideos } from "@/api/videos";
import { fetchExperiment, fetchExperiments } from "@/api/experiments";
import { filterExperiments, filterVideos, libraryStats } from "@/services/libraryService";

export const loadVideos = createAsyncThunk("library/loadVideos", (_, { signal }) => fetchVideos({ signal }));
export const loadVideo = createAsyncThunk("library/loadVideo", (id, { signal }) => fetchVideo(id, { signal }));
export const loadExperiments = createAsyncThunk("library/loadExperiments", (_, { signal }) => fetchExperiments({ signal }));
export const loadExperiment = createAsyncThunk("library/loadExperiment", (id, { signal }) => fetchExperiment(id, { signal }));

export const DEFAULT_FILTERS = { query: "", look: "all", style: "all", from: "", sort: "newest" };

const initialState = {
  videos: { items: [], status: "idle", error: null },
  experiments: { items: [], docs: [], status: "idle", error: null },
  videoById: {}, // id -> { status, data, error }
  experimentById: {},
  filters: DEFAULT_FILTERS,
  view: "grid", // grid | table
};

// one list (videos, experiments)
const listCases = (builder, thunk, key, onDone) => builder
  .addCase(thunk.pending, (state) => { state[key].status = "loading"; state[key].error = null; })
  .addCase(thunk.fulfilled, (state, action) => { state[key].status = "ready"; onDone(state[key], action.payload); })
  .addCase(thunk.rejected, (state, action) => { if (action.meta.aborted) return; state[key].status = "error"; state[key].error = action.error.message; });

// one item by id (a video, an experiment). Old data stays on screen while it reloads.
const itemCases = (builder, thunk, key) => builder
  .addCase(thunk.pending, (state, { meta }) => { state[key][meta.arg] = { data: state[key][meta.arg]?.data ?? null, status: "loading", error: null }; })
  .addCase(thunk.fulfilled, (state, { meta, payload }) => { state[key][meta.arg] = { data: payload, status: "ready", error: null }; })
  .addCase(thunk.rejected, (state, { meta, error }) => { if (meta.aborted) return; state[key][meta.arg] = { data: null, status: "error", error: error.message }; });

const librarySlice = createSlice({
  name: "library",
  initialState,
  reducers: {
    setFilter: (state, { payload }) => { state.filters = { ...state.filters, ...payload }; },
    resetFilters: (state) => { state.filters = DEFAULT_FILTERS; },
    setView: (state, { payload }) => { state.view = payload; },
  },
  extraReducers: (builder) => {
    listCases(builder, loadVideos, "videos", (slot, payload) => { slot.items = payload; });
    listCases(builder, loadExperiments, "experiments", (slot, payload) => { slot.items = payload.experiments; slot.docs = payload.docs; });
    itemCases(builder, loadVideo, "videoById");
    itemCases(builder, loadExperiment, "experimentById");
  },
});

export const { setFilter, resetFilters, setView } = librarySlice.actions;
export default librarySlice.reducer;

// ---- selectors ----
export const selectVideos = (state) => state.library.videos;
export const selectExperiments = (state) => state.library.experiments;
export const selectFilters = (state) => state.library.filters;
export const selectView = (state) => state.library.view;
export const selectVideo = (id) => (state) => state.library.videoById[id];
export const selectExperiment = (id) => (state) => state.library.experimentById[id];
export const selectVisibleVideos = createSelector([(s) => s.library.videos.items, selectFilters], filterVideos);
export const selectVisibleExperiments = createSelector([(s) => s.library.experiments.items, (s) => s.library.filters.query], filterExperiments);
export const selectStats = createSelector([(s) => s.library.videos.items], libraryStats);
