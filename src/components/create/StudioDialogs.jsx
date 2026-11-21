import { useSelector } from "react-redux";
import { selectDialog } from "@/redux/studioSlice";
import CreateDialog from "./CreateDialog";
import RunDialog from "./RunDialog";

/** Shows the Create dialog or the run progress dialog, whichever is open. Mounted once, in the app shell. */
export default function StudioDialogs() {
  const dialog = useSelector(selectDialog);
  if (dialog?.mode === "create") return <CreateDialog key={dialog.idea?.name || dialog.format} format={dialog.format} idea={dialog.idea} />;
  if (dialog?.mode === "run") return <RunDialog />;
  return null;
}
