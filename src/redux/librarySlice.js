import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { fetchVideo, fetchVideos, postDeleteVideo, postPickTry, postPublish } from "@/api/videos";
import { fetchExperiment, fetchExperiments } from "@/api/experiments";
import { fetchIdeaFind, fetchIdeas, postClearIdeaFind, postDeleteIdea, postStartIdeaFind, postStopIdeaFind } from "@/api/ideas";
import { fetchOptimization, fetchOptimizations } from "@/api/optimizations";
import { fetchAnalytics } from "@/api/analytics";
import { filterExperiments, filterIdeas, filterVideos, libraryStats } from "@/services/libraryService";
import { inChannel } from "@/services/channelService";

export const loadVideos = createAsyncThunk("library/loadVideos", (_, { signal }) => fetchVideos({ signal }));
export const deleteVideo = createAsyncThunk("library/deleteVideo", (id) => postDeleteVideo(id));
// mark a finished video as published, or take the mark away (saved in the REELIX database)
export const setPublished = createAsyncThunk("library/setPublished", ({ id, ...body }) => postPublish(id, body));
export const loadVideo = createAsyncThunk("library/loadVideo", (id, { signal }) => fetchVideo(id, { signal }));
// "Use this" on a picture try, then reload the video so every view shows the new pick
export const pickTry = createAsyncThunk("library/pickTry", async ({ id, ...body }, { dispatch }) => { const out = await postPickTry(id, body); dispatch(loadVideo(id)); return out.result; });
export const loadExperiments = createAsyncThunk("library/loadExperiments", (_, { signal }) => fetchExperiments({ signal }));
export const loadIdeas = createAsyncThunk("library/loadIdeas", (_, { signal }) => fetchIdeas({ signal }));
export const deleteIdea = createAsyncThunk("library/deleteIdea", (name) => postDeleteIdea(name));   // hides the idea; nothing is removed on disk
// "Find ideas" from the app: the search runs on the server (server/ideasFind.js); these read, start, stop and clear it
export const loadIdeaFind = createAsyncThunk("library/loadIdeaFind", (_, { signal }) => fetchIdeaFind({ signal }));
export const startIdeaFind = createAsyncThunk("library/startIdeaFind", (body) => postStartIdeaFind(body));
export const stopIdeaFind = createAsyncThunk("library/stopIdeaFind", () => postStopIdeaFind());
export const clearIdeaFind = createAsyncThunk("library/clearIdeaFind", () => postClearIdeaFind());
export const loadAnalytics = createAsyncThunk("library/loadAnalytics", (_, { signal }) => fetchAnalytics({ signal }));
export const loadExperiment = createAsyncThunk("library/loadExperiment", (id, { signal }) => fetchExperiment(id, { signal }));
export const loadOptimizations = createAsyncThunk("library/loadOptimizations", (_, { signal }) => fetchOptimizations({ signal }));
export const loadOptimization = createAsyncThunk("library/loadOptimization", (id, { signal }) => fetchOptimization(id, { signal }));

export const DEFAULT_FILTERS = { query: "", look: "all", style: "all", from: "", sort: "newest", published: "all", expType: "all", expChannel: "all", expFrom: "", expTo: "" };

const initialState = {
  videos: { items: [], status: "idle", error: null },
  experiments: { items: [], docs: [], status: "idle", error: null },
  ideas: { items: [], tags: [], folder: "", status: "idle", error: null },   // tags: the fixed tag list [{ id, label }]
  ideaFind: { status: { state: "idle" }, action: { status: "idle", error: null } }, // the "Find ideas" search and the last start / stop / clear
  analytics: { items: [], stepNames: {}, status: "idle", error: null },
  optimizations: { items: [], readme: "", folder: "", status: "idle", error: null },
  videoById: {}, // id -> { status, data, error }
  experimentById: {},
  optimizationById: {},
  filters: DEFAULT_FILTERS,
  view: "grid", // grid | table
  pageSize: { shorts: 28, videos: 28 }, // per page, kept per tab: 28 by default (the user, 20 Dec 2026)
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
    setPageSize: (state, { payload: { tab, size } }) => { state.pageSize = { ...state.pageSize, [tab]: size }; },
  },
  extraReducers: (builder) => {
    listCases(builder, loadVideos, "videos", (slot, payload) => { slot.items = payload; });
    listCases(builder, loadExperiments, "experiments", (slot, payload) => { slot.items = payload.experiments; slot.docs = payload.docs; });
    builder.addCase(loadIdeaFind.fulfilled, (state, { payload }) => { state.ideaFind.status = payload; });
    for (const thunk of [startIdeaFind, stopIdeaFind, clearIdeaFind]) {
      builder
        .addCase(thunk.pending, (state) => { state.ideaFind.action = { status: "working", error: null }; })
        .addCase(thunk.fulfilled, (state, { payload }) => { state.ideaFind = { status: payload, action: { status: "idle", error: null } }; })
        .addCase(thunk.rejected, (state, { error }) => { state.ideaFind.action = { status: "idle", error: error.message }; });
    }
    listCases(builder, loadIdeas, "ideas", (slot, payload) => { slot.items = payload.ideas; slot.tags = payload.tags || []; slot.folder = payload.folder; });
    builder.addCase(deleteIdea.fulfilled, (state, { meta }) => { state.ideas.items = state.ideas.items.filter((d) => d.name !== meta.arg); });
    listCases(builder, loadAnalytics, "analytics", (slot, payload) => { slot.items = payload.videos; slot.stepNames = payload.stepNames; });
    itemCases(builder, loadVideo, "videoById");
    // a deleted video leaves the lists at once (the server no longer lists it either)
    builder.addCase(deleteVideo.fulfilled, (state, { meta }) => {
      state.videos.items = state.videos.items.filter((v) => v.id !== meta.arg);
      state.analytics.items = state.analytics.items.filter((v) => v.id !== meta.arg);
      delete state.videoById[meta.arg];
    });
    // the published mark changed: show it at once in the lists and on the video's page
    builder.addCase(setPublished.fulfilled, (state, { meta, payload }) => {
      const id = meta.arg.id, listed = state.videos.items.find((v) => v.id === id), open = state.videoById[id]?.data;
      if (listed) { listed.publish = payload.publish; listed.channel = payload.channel; }
      if (open) { open.publish = payload.publish; open.channel = payload.channel; }
    });
    itemCases(builder, loadExperiment, "experimentById");
    listCases(builder, loadOptimizations, "optimizations", (slot, payload) => { slot.items = payload.items; slot.readme = payload.readme || ""; slot.folder = payload.folder; });
    itemCases(builder, loadOptimization, "optimizationById");
  },
});

export const { setFilter, resetFilters, setView, setPageSize } = librarySlice.actions;
export default librarySlice.reducer;

// ---- selectors ----
// Videos, ideas and analytics show only the open channel's (channelSlice). Experiments and optimizations belong to every channel.
const openChannel = (state) => state.channels.current;
const videoItems = createSelector([(s) => s.library.videos.items, openChannel], inChannel);
const ideaItems = createSelector([(s) => s.library.ideas.items, openChannel], inChannel);
const analyticsItems = createSelector([(s) => s.library.analytics.items, openChannel], inChannel);
export const selectVideos = createSelector([(s) => s.library.videos, videoItems], (slot, items) => ({ ...slot, items }));
/** Every channel's videos (the Home page, which sits outside the app frame and its channel switcher). */
export const selectAllVideos = (state) => state.library.videos;
export const selectExperiments = (state) => state.library.experiments;
export const selectIdeas = createSelector([(s) => s.library.ideas, ideaItems], (slot, items) => ({ ...slot, items }));
export const selectIdeaFind = (state) => state.library.ideaFind;
export const selectAnalytics = createSelector([(s) => s.library.analytics, analyticsItems], (slot, items) => ({ ...slot, items }));
export const selectOptimizations = (state) => state.library.optimizations;
export const selectOptimization = (id) => (state) => state.library.optimizationById[id];
export const selectFilters = (state) => state.library.filters;
export const selectView = (state) => state.library.view;
export const selectPageSize = (tab) => (state) => state.library.pageSize[tab] || 12;
export const selectVideo = (id) => (state) => state.library.videoById[id];
export const selectExperiment = (id) => (state) => state.library.experimentById[id];
export const selectVisibleVideos = createSelector([videoItems, selectFilters], filterVideos);
export const selectVisibleExperiments = createSelector([(s) => s.library.experiments.items, selectFilters], filterExperiments);
export const selectVisibleIdeas = createSelector([ideaItems, (s) => s.library.filters.query], filterIdeas);
export const selectStats = createSelector([videoItems], libraryStats);
export const selectAllStats = createSelector([(s) => s.library.videos.items], libraryStats);   // every channel (Home)
