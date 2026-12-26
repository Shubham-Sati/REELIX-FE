import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Spinner } from "@/components/ui";

// How each run state is shown: badge colour, icon, word, progress bar colour.
// "waiting" is not a state the server sends: a running run paused for the Claude usage limit for character photos or for the script or new characters to be approved (run.waiting, .photos, .script, .characters).
export const RUN_STATES = {
  running: { tone: "primary", icon: Spinner, label: "Making", bar: "primary" },
  waiting: { tone: "warning", icon: Clock, label: "Waiting", bar: "warning" },
  finished: { tone: "success", icon: CheckCircle2, label: "Finished", bar: "success" },
  failed: { tone: "danger", icon: XCircle, label: "Failed", bar: "danger" },
  stopped: { tone: "warning", icon: AlertTriangle, label: "Stopped", bar: "warning" },
};

/** The key into RUN_STATES for a run from /api/run. */
export const runStateOf = (run) => (run?.state === "running" && run.waiting ? "waiting" : run?.state);

/** Short text for buttons and cards: "Making · 34%" or "Waiting · until 1:30am". */
export const runLabel = (run) => (run?.waiting?.script ? "Waiting for you to approve the script" : run?.waiting?.characters ? "Waiting for you to approve the characters" : run?.waiting?.photos ? "Waiting for your photos" : run?.waiting ? `Waiting · until ${run.waiting.until}` : `Making${run?.pct != null ? ` · ${run.pct}%` : ""}`);
