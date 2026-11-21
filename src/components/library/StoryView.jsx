import { Card, EmptyState, MediaGrid } from "@/components/ui";
import "./library.css";

/**
 * The story of one video, scene by scene: what is said (speaker, feeling, words) next to the storyboard pictures of that scene.
 * Shown as the "Story" tab on a video's page. video.story comes from the API: { hook, cta, lines, shots }.
 */
export default function StoryView({ video }) {
  const { hook, cta, lines, shots } = video.story;
  const ratio = video.width && video.height ? `${video.width} / ${video.height}` : "9 / 16";
  const sceneIds = [...new Set([...lines.map((l) => l.scene), ...shots.map((s) => s.scene)].filter((id) => id != null))];
  if (!lines.length && !shots.length) return <EmptyState title="No story yet" text="The script and the storyboard appear here when those two steps have finished." />;

  let n = 0; // line number across the whole script
  return (
    <div className="stack">
      {hook && (
        <Card title="Hook" subtitle="The first words the viewer hears">
          <p className="story__hook">{hook}</p>
        </Card>
      )}
      {sceneIds.map((id) => {
        const said = lines.filter((l) => l.scene === id);
        const seen = shots.filter((s) => s.scene === id);
        const pictures = seen.filter((s) => s.image).map((s) => ({ url: s.image, name: s.name, caption: `${s.name} · ${s.text}`.slice(0, 240) }));
        const label = seen.find((s) => s.label)?.label;
        return (
          <Card key={id} title={`Scene ${id}${label ? ` · ${label}` : ""}`} subtitle={`${said.length} lines · ${seen.length} shots`}>
            <div className="story">
              <ol className="story__lines" start={n + 1}>
                {said.map((l) => {
                  n += 1;
                  return (
                    <li key={n}>
                      {l.speaker && <span className="story__speaker">{l.speaker}{l.emotion ? ` · ${l.emotion}` : ""}</span>}
                      {l.text}
                    </li>
                  );
                })}
              </ol>
              <div className="story__board">
                {pictures.length ? <MediaGrid items={pictures} min={video.height > video.width ? 76 : 136} ratio={ratio} /> : <p className="muted">No pictures for this scene in the folder yet.</p>}
              </div>
            </div>
          </Card>
        );
      })}
      {cta && (
        <Card title="Ending" subtitle="The closing ask">
          <p>{cta}</p>
        </Card>
      )}
    </div>
  );
}
