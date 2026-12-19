import { useState } from "react";
import { Link2, Scissors } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import { Button, EmptyState } from "@/components/ui";
import CutClips from "@/components/extras/CutClips";
import ClipsView from "@/components/extras/ClipsView";
import "./pages.css";

/** Clips (sidebar): the clips cut from YouTube links. Clips of our own videos are in each channel's Clips tab (19 Dec 2026). */
export default function Clips() {
  const [open, setOpen] = useState(false);
  const cutButton = <Button variant="primary" icon={Link2} onClick={() => setOpen(true)}>Cut clips from a YouTube link</Button>;
  return (
    <>
      <PageHeader title="Clips from YouTube links" subtitle="Short vertical clips cut from someone else's video: for study, or with the owner's permission. Clips of your own videos are in each channel's Clips tab." actions={cutButton} />
      <ClipsView source="youtube" empty={<EmptyState icon={Scissors} title="No clips from links yet" text="Paste a YouTube link to cut a few vertical clips from it." action={cutButton} />} />
      {open && <CutClips onClose={() => setOpen(false)} />}
    </>
  );
}
