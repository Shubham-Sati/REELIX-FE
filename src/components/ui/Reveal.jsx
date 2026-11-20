import { useRef } from "react";
import cn from "@/utils/cn";
import useInView from "@/hooks/useInView";
import "./Reveal.css";

/** Fades and slides its content in the first time it scrolls into view. delay is in ms. */
export default function Reveal({ delay = 0, as: Tag = "div", className, children, ...rest }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, rootMargin: "-40px" });
  return (
    <Tag ref={ref} className={cn("ui-reveal", seen && "is-seen", className)} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}
