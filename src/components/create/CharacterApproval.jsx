import { useDispatch, useSelector } from "react-redux";
import { Check, UserRound } from "lucide-react";
import { Button, Card, MediaGrid } from "@/components/ui";
import { approveCharacters, selectAction } from "@/redux/studioSlice";
import "./create.css";

const tiles = (list) => list.map((p) => ({ url: p.url, name: p.hindi ? `${p.name} · ${p.hindi}` : p.name, caption: p.wears, group: p.isNew ? "1" : "2" }));
const LABEL = { 1: "New, waiting for your approval", 2: "Already approved" };

/**
 * Step "You approve the new characters" (Puppet 2D): the run waits here, with no timer. Only the characters of this story, one per
 * picture, in two sections: new, and already approved in an earlier video. A click opens the picture large, the arrows go to the next.
 * Changes are asked for in the Claude chat; the new picture then appears here by itself. Shown inside RunStatus while run.characters is set.
 */
export default function CharacterApproval({ request }) {
  const dispatch = useDispatch();
  const action = useSelector(selectAction);
  const { people } = request, fresh = people.filter((p) => p.isNew).length;
  return (
    <div className="photos">
      <p className="photos__banner"><UserRound size={14} aria-hidden="true" />
        <span>{fresh === 1 ? "1 new character" : `${fresh} new characters`} · once approved, every later video uses exactly this look{request.round > 1 ? ` · version ${request.round}` : ""}</span>
      </p>
      <Card><MediaGrid items={tiles(people)} min={150} ratio="3 / 4" fit="contain" groupBy={(p) => p.group} groupLabel={(k) => LABEL[k]} /></Card>
      {action.error && <p className="photos__note">{action.error}</p>}
      <div className="photos__actions character-ok__actions">
        <span className="muted grow">Not right? Tell Claude in the chat what to change. The new picture appears here.</span>
        <Button variant="primary" icon={Check} disabled={action.status === "working"} onClick={() => dispatch(approveCharacters({ hash: request.hash }))}>{fresh === 1 ? "Approve" : "Approve all"}</Button>
      </div>
    </div>
  );
}
