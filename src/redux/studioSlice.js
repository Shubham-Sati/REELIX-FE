import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchCreateOptions, fetchRun, postAddPhotos, postAnswerPhotos, postAnswerScript, postApproveCharacters, postClearRun, postOrderPhotos, postStartRun, postStopRun } from "@/api/studio";

// Making a video from the UI: the look tree options, the run that is going on, and which dialog is open.
export const loadCreateOptions = createAsyncThunk("studio/loadCreateOptions", (_, { signal }) => fetchCreateOptions({ signal }));
export const loadRun = createAsyncThunk("studio/loadRun", (_, { signal }) => fetchRun({ signal }));
export const startRun = createAsyncThunk("studio/startRun", (body) => postStartRun(body));
export const stopRun = createAsyncThunk("studio/stopRun", () => postStopRun());
export const clearRun = createAsyncThunk("studio/clearRun", () => postClearRun());
// character photos (the run's photos step): each answers with the fresh run status
export const addPhotos = createAsyncThunk("studio/addPhotos", (body) => postAddPhotos(body));
export const orderPhotos = createAsyncThunk("studio/orderPhotos", (body) => postOrderPhotos(body));
export const answerPhotos = createAsyncThunk("studio/answerPhotos", (body) => postAnswerPhotos(body));
export const approveCharacters = createAsyncThunk("studio/approveCharacters", (body) => postApproveCharacters(body));   // Puppet 2D: the new characters are right
export const answerScript = createAsyncThunk("studio/answerScript", (body) => postAnswerScript(body));   // Puppet 2D: approve, or ask for changes

const initialState = {
  dialog: null, // null | { mode: "create", format, idea? } | { mode: "run" }   (idea = a saved idea that fills in step 1)
  draft: null, // what was typed in the Create dialog when it was closed without starting: { title, about }
  options: { data: null, status: "idle", error: null },
  run: { state: "idle" },
  action: { status: "idle", error: null }, // the last start / stop / clear
};

const studioSlice = createSlice({
  name: "studio",
  initialState,
  reducers: {
    openCreate: (state, { payload }) => {
      const p = typeof payload === "string" ? { format: payload } : payload || {};
      state.dialog = { mode: "create", format: p.idea?.format || p.format || "short", idea: p.idea || null };
      state.action = initialState.action;
    },
    openRun: (state) => { state.dialog = { mode: "run" }; state.action = initialState.action; },
    closeDialog: (state, { payload }) => { state.dialog = null; if (payload?.draft) state.draft = payload.draft; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadCreateOptions.pending, (state) => { state.options.status = "loading"; state.options.error = null; })
      .addCase(loadCreateOptions.fulfilled, (state, { payload }) => { state.options = { data: payload, status: "ready", error: null }; })
      .addCase(loadCreateOptions.rejected, (state, { meta, error }) => { if (!meta.aborted) { state.options.status = "error"; state.options.error = error.message; } })
      .addCase(loadRun.fulfilled, (state, { payload }) => { state.run = payload; })
      .addCase(startRun.fulfilled, (state, { payload }) => { state.run = payload; state.dialog = { mode: "run" }; state.draft = null; state.action = initialState.action; })
      .addCase(stopRun.fulfilled, (state, { payload }) => { state.run = payload; state.action = initialState.action; })
      .addCase(clearRun.fulfilled, (state, { payload }) => { state.run = payload; state.dialog = null; state.action = initialState.action; });
    for (const thunk of [addPhotos, orderPhotos, answerPhotos, answerScript, approveCharacters]) builder.addCase(thunk.fulfilled, (state, { payload }) => { const { result, ...run } = payload; state.run = run; state.action = { status: "idle", error: null, result }; });
    for (const thunk of [startRun, stopRun, clearRun, addPhotos, orderPhotos, answerPhotos, answerScript, approveCharacters]) {
      builder
        .addCase(thunk.pending, (state) => { state.action = { status: "working", error: null }; })
        .addCase(thunk.rejected, (state, { error }) => { state.action = { status: "idle", error: error.message }; });
    }
  },
});

export const { openCreate, openRun, closeDialog } = studioSlice.actions;
export default studioSlice.reducer;

export const selectDialog = (state) => state.studio.dialog;
export const selectDraft = (state) => state.studio.draft;
export const selectCreateOptions = (state) => state.studio.options;
export const selectRun = (state) => state.studio.run;
export const selectAction = (state) => state.studio.action;
export const selectBusy = (state) => state.studio.run.state === "running";
