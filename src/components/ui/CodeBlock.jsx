import { useRef } from "react";
import useScrollHandOff from "@/hooks/useScrollHandOff";
import CopyButton from "./CopyButton";
import "./CodeBlock.css";

/** Plain text in a scroll box with a copy button: logs, code files, prompts. */
export default function CodeBlock({ text, title, maxHeight = 280 }) {
  const box = useRef(null);
  useScrollHandOff(box); // at the end of the text, whatever is around it scrolls on
  return (
    <div className="ui-code">
      <div className="ui-code__bar">
        <span className="mono">{title}</span>
        <CopyButton text={text} label="Copy all" />
      </div>
      <pre ref={box} style={{ maxHeight }}>{text}</pre>
    </div>
  );
}
