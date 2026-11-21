import { useDispatch, useSelector } from "react-redux";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui";
import { openCreate, openRun, selectBusy } from "@/redux/studioSlice";

/** "Create short" / "Create video". While a video is being made it opens the progress panel instead (one at a time on this Mac). */
export default function CreateButton({ format = "short", variant = "primary", ...rest }) {
  const dispatch = useDispatch();
  const busy = useSelector(selectBusy);
  return (
    <Button variant={busy ? "secondary" : variant} icon={Plus} title={busy ? "A video is being made. Click to see its progress." : undefined}
      onClick={() => dispatch(busy ? openRun() : openCreate(format))} {...rest}>
      {format === "video" ? "Create video" : "Create short"}
    </Button>
  );
}
