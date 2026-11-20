import AudioPlayer from "./AudioPlayer";

/** Several sounds in a tidy grid. items: [{ url, name, caption? }] */
export default function AudioList({ items }) {
  return (
    <div className="ui-audio-list">
      {items.map((it) => <AudioPlayer key={it.url} src={it.url} name={it.name} caption={it.caption} />)}
    </div>
  );
}
