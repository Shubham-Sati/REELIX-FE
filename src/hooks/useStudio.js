import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadIdeas, loadVideos } from "@/redux/librarySlice";
import { loadCreateOptions, loadRun, selectCreateOptions, selectRun } from "@/redux/studioSlice";

/** The look tree for the Create dialog and the Home page: { data, status, error }. Loads when first needed. */
export function useCreateOptions() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadCreateOptions()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectCreateOptions);
}

/** Keeps the run status fresh: every 4 s while a video is being made, every 20 s otherwise. Reloads the library when a run ends. */
export function useRunPolling() {
  const dispatch = useDispatch();
  const run = useSelector(selectRun);
  const running = run.state === "running";
  const before = useRef(running);

  useEffect(() => {
    dispatch(loadRun());
    const timer = setInterval(() => dispatch(loadRun()), running ? 4000 : 20000);
    return () => clearInterval(timer);
  }, [dispatch, running]);

  useEffect(() => {
    if (before.current !== running) { dispatch(loadVideos()); dispatch(loadIdeas()); } // a run started or ended: lists changed
    before.current = running;
  }, [dispatch, running]);

  return run;
}
