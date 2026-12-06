import { useRef, useState } from "react";
import { ImageUp } from "lucide-react";
import Button from "./Button";
import cn from "@/utils/cn";
import "./FileDrop.css";

/**
 * Drop zone + "Choose" button for picking files (several at once with `multiple`). `onFiles(File[])` gets what was picked or
 * dropped, already cut to `max`. `compact` = one line (used above a filled list). Disabled while `busy`.
 */
export default function FileDrop({ onFiles, accept = "image/*", multiple = true, max, label = "Drop files here, or", button = "Choose files", hint, compact = false, busy = false }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const send = (list) => { const files = [...(list || [])].filter((f) => !accept || accept === "*" || accept.split(",").some((a) => matches(f, a.trim()))); if (files.length) onFiles(max ? files.slice(0, max) : files); };
  return (
    <div className={cn("ui-drop", compact && "ui-drop--compact", over && "is-over", busy && "is-busy")}
      onDragOver={(e) => { e.preventDefault(); if (!busy) setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) send(e.dataTransfer.files); }}>
      <ImageUp size={compact ? 14 : 18} aria-hidden="true" className="ui-drop__icon" />
      <span>{label}</span>
      <Button size="sm" disabled={busy} onClick={() => input.current?.click()}>{button}</Button>
      {hint && <span className="ui-drop__hint">{hint}</span>}
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

/** "image/*" matches any image, ".heic" matches by name, "image/png" exactly. */
function matches(file, rule) {
  if (rule.startsWith(".")) return file.name.toLowerCase().endsWith(rule.toLowerCase());
  if (rule.endsWith("/*")) return (file.type || "").startsWith(rule.slice(0, -1));
  return file.type === rule;
}
