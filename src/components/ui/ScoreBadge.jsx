import { AlertTriangle, CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import Badge from "./Badge";
import { formatScore, scoreTone, scoreWord } from "@/utils/format";

const ICONS = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, neutral: MinusCircle };

/** Review score (0-10) as a status badge: icon + number, so it never depends on colour alone. */
export default function ScoreBadge({ score }) {
  const tone = scoreTone(score);
  return (
    <Badge tone={tone} icon={ICONS[tone]} title={`Review score: ${scoreWord(score)}`}>
      <span className="num">{formatScore(score)}</span>
    </Badge>
  );
}
