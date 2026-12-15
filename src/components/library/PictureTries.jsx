import { useState } from "react";
import { Card, Segmented } from "@/components/ui";
import TriesTimeline from "./TriesTimeline";

const SHOW = [{ value: "redrawn", label: "Redrawn only" }, { value: "all", label: "All" }];

/** The All pictures tab's first cards: hero and shot pictures, each with every try (oldest to newest, green = used). */
export default function PictureTries({ tries, videoId, ratio }) {
  const [show, setShow] = useState("redrawn");
  const shots = tries?.shots || [], heroes = tries?.heroes || [];
  const redrawn = shots.filter((g) => g.items.length > 1).length;
  return (
    <>
      {heroes.length > 0 && (
        <Card title="Hero pictures" subtitle={`${heroes.length} characters · green border = the one every shot is drawn from`}>
          <TriesTimeline groups={heroes} videoId={videoId} ratio="3 / 4" />
        </Card>
      )}
      {shots.length > 0 && (
        <Card title="Shot pictures" subtitle={`${shots.length} shots · ${redrawn} redrawn · green border = the one in the video`}
          actions={<Segmented label="Show" options={SHOW} value={show} onChange={setShow} />}>
          <TriesTimeline groups={shots} videoId={videoId} ratio={ratio} onlyRedrawn={show === "redrawn"} />
        </Card>
      )}
    </>
  );
}
