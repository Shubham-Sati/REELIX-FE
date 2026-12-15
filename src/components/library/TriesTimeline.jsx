import { useState } from "react";
import { useDispatch } from "react-redux";
import { ArrowRight, Check } from "lucide-react";
import { Badge, Button, Lightbox, Thumb } from "@/components/ui";
import { pickTry } from "@/redux/librarySlice";
import "./TriesTimeline.css";

/**
 * Every try of each picture, oldest to newest (user, 6 Dec 2026). The try the video uses has the green border and "used";
 * under it, who picked it (first try, best of N, picked by you). "Use this" makes another try the used one; it shows only while the shot is not made yet (canPick).
 * groups: [{ name, kind, items: [{ try, url, faults, used }], picked }] from server/tries.js.
 */
export default function TriesTimeline({ groups, videoId, ratio = "9 / 16", onlyRedrawn = false }) {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const shown = onlyRedrawn ? groups.filter((g) => g.items.length > 1) : groups;
  const flat = shown.flatMap((g) => g.items.map((i) => ({ url: i.url, name: `${g.name} try ${i.try}`, caption: `${g.name} · try ${i.try}${i.used ? " · used" : ""}${i.faults != null ? ` · ${i.faults} fault(s)` : ""}` })));
  const indexOf = (g, i) => flat.findIndex((f) => f.name === `${g.name} try ${i.try}`);

  const use = async (g, i) => {
    setBusy(`${g.name}:${i.try}`); setNote("");
    try {
      const r = await dispatch(pickTry({ id: videoId, kind: g.kind, name: g.name, try: i.try })).unwrap();
      setNote(r?.clipMadeFromOld ? `${g.name}: try ${i.try} is used now. Its clip was made from the old picture: make it again before the render.` : `${g.name}: try ${i.try} is used now.`);
    } catch (e) { setNote(`Could not switch ${g.name}: ${e?.message || e}`); }
    setBusy("");
  };

  return (
    <div className="tries">
      {note && <p className="tries__note">{note}</p>}
      {shown.map((g) => (
        <div key={g.name} className="tries__row">
          <div className="tries__name">
            <span className="tries__label">{g.name}</span>
            <span className="muted">{g.items.length === 1 ? "1 try" : `${g.items.length} tries`}</span>
          </div>
          <div className="tries__line">
            {g.items.map((i, n) => (
              <div key={i.try} className="tries__step">
                {n > 0 && <ArrowRight className="tries__arrow" aria-hidden="true" />}
                <figure className={`tries__item${i.used ? " is-used" : ""}`}>
                  <Thumb src={i.url} alt={`${g.name} try ${i.try}`} ratio={ratio} selected={i.used} mark={i.used ? <><Check aria-hidden="true" className="tries__check" />used</> : null} onOpen={() => setOpen(indexOf(g, i))} />
                  <figcaption className="tries__cap">
                    <span>try {i.try}</span>
                    {i.faults != null && <span className="muted">{i.faults === 0 ? "no faults" : `${i.faults} fault${i.faults > 1 ? "s" : ""}`}</span>}
                  </figcaption>
                  {i.used
                    ? <Badge tone="success">{g.picked}</Badge>
                    : g.canPick && <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => use(g, i)}>{busy === `${g.name}:${i.try}` ? "Switching" : "Use this"}</Button>}
                </figure>
              </div>
            ))}
          </div>
        </div>
      ))}
      {open != null && open >= 0 && <Lightbox items={flat} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
