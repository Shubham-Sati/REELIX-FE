import { useState } from "react";
import { Download } from "lucide-react";
import { Button, Card, CopyButton, Segmented } from "@/components/ui";
import "./UploadText.css";

/** Everything to paste into YouTube Studio in one place (user, 6 Dec 2026): title, description, tags and subtitles,
 *  in English and Hindi. Comes from youtube.md / youtube.hi.md and subtitles.en.srt / subtitles.hi.srt (REELIX "subtitles" step). */
export default function UploadText({ langs }) {
  const [code, setCode] = useState(langs[0].code);
  const l = langs.find((x) => x.code === code) || langs[0];
  const fields = [["Title", l.title], ["Description", l.description], ["Hashtags", l.hashtags], ["Chapters", l.chapters], ["Tags", l.tags]].filter(([, v]) => v);
  return (
    <Card title="YouTube upload text" subtitle="Title, description, tags and subtitles: copy each into YouTube Studio"
      actions={langs.length > 1 && <Segmented label="Language" options={langs.map((x) => ({ value: x.code, label: x.label }))} value={l.code} onChange={setCode} />}>
      <div className="upload" lang={l.code}>
        {fields.map(([name, text]) => (
          <section key={name} className="upload__field">
            <div className="upload__head"><span className="upload__label">{name}</span><CopyButton text={text} variant="secondary">Copy</CopyButton></div>
            <pre className="upload__text">{text}</pre>
          </section>
        ))}
        <section className="upload__field">
          <div className="upload__head">
            <span className="upload__label">Subtitles {l.subtitlesFile && <span className="muted">({l.subtitlesFile})</span>}</span>
            {l.subtitles && (
              <span className="upload__actions">
                <CopyButton text={l.subtitles} variant="secondary">Copy</CopyButton>
                <Button size="sm" variant="secondary" icon={Download} href={l.subtitlesUrl} download={l.subtitlesFile}>Download</Button>
              </span>
            )}
          </div>
          {l.subtitles
            ? <pre className="upload__text upload__text--subs">{l.subtitles}</pre>
            : <p className="muted">No subtitles yet. They are made at the end of the run (Subtitles step).</p>}
          {l.subtitles && <p className="muted upload__hint">Copy gives the text only. For YouTube Studio use Download (the .srt keeps the times): Subtitles, Add language ({l.label}), Upload file, With timing.</p>}
        </section>
      </div>
    </Card>
  );
}
