import { useMemo } from "react";
import { Marked } from "marked";
import cn from "@/utils/cn";
import "./Markdown.css";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function render(text, baseUrl) {
  const md = new Marked({ gfm: true });
  md.use({
    // raw HTML inside a note is shown as text, never run
    renderer: { html: (token) => escapeHtml(token.text ?? token.raw ?? "") },
    walkTokens(token) {
      if (token.type === "link" && /^\s*(javascript|data|vbscript):/i.test(token.href || "")) token.href = "#";
      if (token.type === "image" && baseUrl && !/^([a-z]+:|\/)/i.test(token.href || "")) token.href = baseUrl + token.href.replace(/^\.\//, "");
    },
  });
  return md.parse(text || "");
}

/** Shows a markdown note (review.md, youtube.md, STATS.md ...). baseUrl makes pictures with relative paths work. */
export default function Markdown({ text, baseUrl, className }) {
  const html = useMemo(() => render(text, baseUrl), [text, baseUrl]);
  return <div className={cn("ui-md", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
