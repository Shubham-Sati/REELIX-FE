import CopyButton from "./CopyButton";
import "./CodeBlock.css";

/** Plain text in a scroll box with a copy button: logs, code files, prompts. */
export default function CodeBlock({ text, title, maxHeight = 280 }) {
  return (
    <div className="ui-code">
      <div className="ui-code__bar">
        <span className="mono">{title}</span>
        <CopyButton text={text} label="Copy all" />
      </div>
      <pre style={{ maxHeight }}>{text}</pre>
    </div>
  );
}
