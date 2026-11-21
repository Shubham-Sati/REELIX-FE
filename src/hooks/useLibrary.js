import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadAnalytics, loadExperiment, loadExperiments, loadIdeas, loadVideo, loadVideos, selectAnalytics, selectExperiment, selectExperiments, selectIdeas, selectVideo, selectVideos } from "@/redux/librarySlice";

// Each hook loads its data when the screen opens (always fresh: the folders change while REELIX runs)
// and returns { items | data, status: idle | loading | ready | error, error }.

export function useVideos() {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadVideos()); return () => request.abort(); }, [dispatch]);
  return useSelector(selectVideos);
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
