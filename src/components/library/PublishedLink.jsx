import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui";

/** Where the link of a published video goes, as a short name for the button. */
const siteOf = (link) => { try { const h = new URL(link).hostname.replace(/^(www|m)\./, ""); return /youtu\.?be/.test(h) ? "YouTube" : /instagram/.test(h) ? "Instagram" : /tiktok/.test(h) ? "TikTok" : h; } catch { return ""; } };

/**
 * The saved link of a published video, as a button that opens it in a new browser tab. Draws nothing when the video has
 * no link (or one that is not a web address). `compact` = icon only (table rows). Inside a clickable row the click stays here.
 */
export default function PublishedLink({ video, compact = false, variant = "secondary" }) {
  const link = video?.publish?.published ? String(video.publish.link || "").trim() : "";
  if (!/^https?:\/\//i.test(link)) return null;
  const site = siteOf(link);
  return (
    <Button variant={variant} size="sm" icon={ExternalLink} href={link} target="_blank" rel="noopener noreferrer"
      title={`Open the published video${site ? ` on ${site}` : ""}: ${link}`} aria-label={compact ? `Open the published video${site ? ` on ${site}` : ""}` : undefined}
      onClick={(e) => e.stopPropagation()}>
      {compact ? null : `Open on ${site || "the web"}`}
    </Button>
  );
}
