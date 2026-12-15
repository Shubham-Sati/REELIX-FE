import { AudioList, CodeBlock, Collapsible, CopyButton, KeyValue, Markdown, MediaGrid, Table } from "@/components/ui";
import TriesTimeline from "./TriesTimeline";
import "./library.css";

const count = (block) => (block.items ? `${block.items.length}` : block.rows ? `${block.rows.length} rows` : "");

// A block from the API (server/steps.js) -> the shared component that draws it.
function body(block, ratio, tableMaxHeight) {
  switch (block.type) {
    case "kv":
      return <KeyValue items={block.items} />;
    case "table":
      return (
        <Table maxHeight={tableMaxHeight ?? undefined} rows={block.rows}
          columns={block.columns.map((header, i) => ({ key: String(i), header, wide: header === block.wide, nowrap: i === 0, render: (row) => row[i], sortValue: (row) => row[i] }))} />
      );
    case "images":
      return <MediaGrid items={block.items} ratio={block.fit === "contain" ? "3 / 4" : ratio} fit={block.fit} min={108} />;
    case "videos":
      return <MediaGrid kind="video" items={block.items} ratio={ratio} min={block.large ? 190 : 118} />;
    case "audio":
      return <AudioList items={block.items} />;
    case "markdown":
      return (
        <div className="step-md">
          {block.copy && <CopyButton text={block.text} variant="secondary" className="step-md__copy">Copy text</CopyButton>}
          <Markdown text={block.text} />
        </div>
      );
    case "code":
      return <div className="stack">{block.items.map((f) => <Collapsible key={f.name} title={f.name} meta={`${f.text.split("\n").length} lines`}><CodeBlock title={f.name} text={f.text} maxHeight={420} /></Collapsible>)}</div>;
    case "log":
      return <CodeBlock title={block.title.replace(/^Log: /, "")} text={block.text} />;
    case "tries":
      return <TriesTimeline groups={block.items} videoId={block.videoId} ratio={block.kind === "hero" ? "3 / 4" : ratio} />;
    case "note":
      return <p className="step-note">{block.text}</p>;
    default:
      return null;
  }
}

/**
 * Draws everything one pipeline step produced. `ratio` is the video's shape, used for its pictures and clips.
 * `tableMaxHeight` gives long tables their own scrollbar; pass null when the blocks already sit in a scrolling box.
 */
export default function StepBlocks({ blocks, ratio = "9 / 16", tableMaxHeight = 380 }) {
  return (
    <div className="step-blocks">
      {blocks.map((block, i) => {
        const content = body(block, ratio, tableMaxHeight);
        if (block.type === "note") return <div key={i}>{content}</div>;
        if (block.collapsed || block.type === "log" || block.type === "code") {
          return <Collapsible key={i} title={block.title} meta={count(block)}>{content}</Collapsible>;
        }
        return (
          <div key={i} className="step-block">
            {block.title && <h4 className="step-block__title">{block.title}{count(block) && block.type !== "kv" && <span className="muted"> · {count(block)}</span>}</h4>}
            {content}
          </div>
        );
      })}
    </div>
  );
}
