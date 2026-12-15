import { CheckCircle2, CircleDashed, FlaskConical, Lightbulb, XCircle } from "lucide-react";

// The states an optimization can be in (REELIX/optimizations/<id>/meta.json "status"). Every status shows a word and an
// icon, never colour alone. Open ones are "next to do"; done and rejected are finished.
export const OPT_STATUS = {
  testing: { label: "Testing", tone: "warning", icon: FlaskConical, open: true },
  next: { label: "Next", tone: "primary", icon: CircleDashed, open: true },
  idea: { label: "Idea", tone: "neutral", icon: Lightbulb, open: true },
  done: { label: "Done", tone: "success", icon: CheckCircle2, open: false },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle, open: false },
};
export const optStatus = (status) => OPT_STATUS[status] || OPT_STATUS.idea;
