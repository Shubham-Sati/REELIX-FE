import { useEffect, useRef } from "react";
import useInView from "@/hooks/useInView";

/** Silent looping video for previews. It only loads and plays while it is on screen and `active` is true. */
export default function LoopVideo({ src, poster, active = true, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { rootMargin: "80px" });
  const play = active && inView;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (play) video.play().catch(() => {});
    else video.pause();
  }, [play]);

  return <video ref={ref} className={className} src={play || !poster ? src : undefined} poster={poster || undefined} muted loop playsInline preload="none" />;
}
