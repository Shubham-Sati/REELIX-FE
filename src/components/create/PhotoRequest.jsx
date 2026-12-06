import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, Camera, Search } from "lucide-react";
import { Badge, Button, Card, FileDrop, ThumbList } from "@/components/ui";
import { addPhotos, answerPhotos, orderPhotos, selectAction } from "@/redux/studioSlice";
import readFiles from "@/utils/readFiles";
import "./create.css";

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,.heic,.heif";
const KIND = { animal: "Animal", creature: "Creature", object: "Object", human: "Person" };

/** One character: its drop zone (several photos at once) or, once it has photos, the row of up to 6 (drag to reorder, × to remove). */
function CharacterPhotos({ who, max, busy, onBusy }) {
  const dispatch = useDispatch();
  const [note, setNote] = useState("");
  const photos = who.photos || [];
  const room = max - photos.length;
  const upload = async (files) => {
    onBusy(true); setNote("");
    try {
      const res = await dispatch(addPhotos({ slug: who.slug, files: await readFiles(files.slice(0, room)) })).unwrap();
      const skipped = files.length - Math.min(files.length, room) + (res.result?.skipped || 0), bad = res.result?.bad || [];
      setNote([skipped > 0 && `${skipped} not added: at most ${max} photos.`, bad.length > 0 && `Not a photo or too big: ${bad.join(", ")}.`].filter(Boolean).join(" "));
    } catch (e) { setNote(e.message); }
    onBusy(false);
  };
  const order = (keys) => { onBusy(true); dispatch(orderPhotos({ slug: who.slug, order: keys })).finally(() => onBusy(false)); };
  const search = who.kind === "human" ? "No photos: drawn from the description." : "No photos: REELIX searches photos for you.";
  return (
    <Card title={who.who} subtitle={[KIND[who.kind] || who.kind, who.species, who.shots ? `in ${who.shots} shot${who.shots === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ")}
      actions={<Badge tone={photos.length ? "success" : "neutral"}>{photos.length} of {max}</Badge>}>
      <div className="photos__body">
        {photos.length > 0 && (
          <ThumbList items={photos.map((p, i) => ({ key: p.name, url: p.url, label: `photo ${i + 1}` }))} slots={max} firstLabel="main" busy={busy}
            onReorder={order} onRemove={(name) => order(photos.map((p) => p.name).filter((n) => n !== name))} />
        )}
        {room > 0 && <FileDrop accept={ACCEPT} max={room} busy={busy} compact={photos.length > 0} onFiles={upload}
          label={photos.length ? `Add up to ${room} more:` : `Drop up to ${max} photos here, or`} button="Choose photos"
          hint={photos.length ? "Drag to reorder: photo 1 is the main one." : search} />}
        {room === 0 && <p className="muted photos__hint">Drag to reorder: photo 1 is the main one. Remove one to add another.</p>}
        {note && <p className="photos__note">{note}</p>}
      </div>
    </Card>
  );
}

/**
 * Step "Character photos": the run waits here (cli/pipeline.mjs, photos step) for up to 6 real photos per character.
 * Shown inside RunStatus while run.photos is set. 5 minutes with no change = the run carries on by itself.
 */
export default function PhotoRequest({ request }) {
  const dispatch = useDispatch();
  const working = useSelector(selectAction).status === "working";
  const [busy, setBusy] = useState(false);
  const until = request.until ? new Date(request.until).toTimeString().slice(0, 5) : "";
  const given = request.characters.filter((c) => c.photos?.length).length;
  return (
    <div className="photos">
      <p className="photos__banner"><Camera size={14} aria-hidden="true" />
        <span>Waiting for your photos · {request.characters.length} character{request.characters.length === 1 ? "" : "s"} found{until ? ` · with no change, it carries on at ${until}` : ""}</span>
      </p>
      {request.characters.map((c) => <CharacterPhotos key={c.slug} who={c} max={request.max || 6} busy={busy || working} onBusy={setBusy} />)}
      <div className="photos__actions">
        {!given && <Button icon={Search} disabled={busy || working} onClick={() => dispatch(answerPhotos({ answer: "skip" }))}>Skip, search for me</Button>}
        <Button variant="primary" iconRight={ArrowRight} disabled={busy || working} title={given ? "Uses your photos; characters without photos get a photo search" : undefined} onClick={() => dispatch(answerPhotos({ answer: "continue" }))}>Continue</Button>
      </div>
    </div>
  );
}
