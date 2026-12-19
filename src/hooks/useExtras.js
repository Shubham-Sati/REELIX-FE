import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadClips, loadExtra, selectAllClips, selectClips, selectExtra } from "@/redux/extrasSlice";

/** The extra job (thumbnail choices, Hindi version, clips): { job, action }. Asks every 2 s while one runs (else every 20 s)
 *  and calls onEnd(job) once when it ends, so the page can read the new files. */
export function useExtra(onEnd) {
  const dispatch = useDispatch();
  const extra = useSelector(selectExtra);
  const running = extra.job.state === "running";
  const before = useRef(running);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    const request = dispatch(loadExtra());
    const timer = setInterval(() => dispatch(loadExtra()), running ? 2000 : 20000);
    return () => { request.abort(); clearInterval(timer); };
  }, [dispatch, running]);
  useEffect(() => {
    if (before.current && !running) end.current?.(extra.job);
    before.current = running;
  }, [running, extra.job]);
  return extra;
}

/** The clips jobs (REELIX/clips) of the open channel, newest first. `all`: every channel's (a video's own page). */
export function useClips({ all = false } = {}) {
  const dispatch = useDispatch();
  useEffect(() => { const request = dispatch(loadClips()); return () => request.abort(); }, [dispatch]);
  return useSelector(all ? selectAllClips : selectClips);
}
