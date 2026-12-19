import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadAnalytics, loadIdeaFind, selectIdeaFind, loadExperiment, loadExperiments, loadIdeas, loadOptimization, loadOptimizations, loadVideo, loadVideos, selectAnalytics, selectExperiment, selectExperiments, selectIdeas, selectOptimization, selectOptimizations, selectVideo, selectVideos, selectAllVideos } from "@/redux/librarySlice";

// Each hook loads its data when the screen opens (always fresh: the folders change while REELIX runs)
// and returns { items | data, status: idle | loading | ready | error, error }.

/** The open channel's videos. `all`: every channel's (the Home page). */
export function useVideos({ all = false } = {}) {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadVideos()); return () => request.abort(); }, [dispatch]);
  return useSelector(all ? selectAllVideos : selectVideos);
}

export function useVideo(id) {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadVideo(id)); return () => request.abort(); }, [dispatch, id]);
  return useSelector(selectVideo(id)) || { data: null, status: "loading", error: null };
}

export function useExperiments() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadExperiments()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectExperiments);
}

export function useExperiment(id) {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadExperiment(id)); return () => request.abort(); }, [dispatch, id]);
  return useSelector(selectExperiment(id)) || { data: null, status: "loading", error: null };
}

export function useIdeas() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadIdeas()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectIdeas);
}

export function useAnalytics() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadAnalytics()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectAnalytics);
}

export function useOptimizations() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadOptimizations()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectOptimizations);
}

export function useOptimization(id) {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadOptimization(id)); return () => request.abort(); }, [dispatch, id]);
  return useSelector(selectOptimization(id)) || { data: null, status: "loading", error: null };
}

/** The "Find ideas" search: { status, action }. Asks every 3 s while it runs (else every 20 s), and reloads the ideas when it ends. */
export function useIdeaFind() {
  const dispatch = useDispatch();
  const find = useSelector(selectIdeaFind);
  const running = find.status.state === "running";
  const before = useRef(running);
  useEffect(() => {
    const request = dispatch(loadIdeaFind());
    const timer = setInterval(() => dispatch(loadIdeaFind()), running ? 3000 : 20000); // slow check too: a search may start in another tab
    return () => { request.abort(); clearInterval(timer); };
  }, [dispatch, running]);
  useEffect(() => {
    if (before.current && !running) dispatch(loadIdeas()); // the search ended: the new list is on disk
    before.current = running;
  }, [dispatch, running]);
  return find;
}
