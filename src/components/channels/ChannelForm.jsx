import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { AudioPlayer, Avatar, Button, FileDrop, Modal, Segmented, Select, Steps, TextField } from "@/components/ui";
import { LANGUAGES, blankChannel, looksOf } from "@/services/channelService";
import "./channels.css";

const STEPS = ["Name and logo", "Script style", "Making videos"];
/** One labelled row like the Create dialog's: label, the control, a short muted note. */
const Line = ({ label, note, children }) => (
  <div className="channel-form__line"><span className="channel-form__label">{label}</span>{children}{note && <span className="muted">{note}</span>}</div>
);
const MAX_LOGO = 2 * 1024 * 1024;

/**
 * Create or edit a channel, in three steps. `channel` = the one being edited (none = a new one). `options` = the create options
 * (styles, looks, voices, music moods with their samples) so the choices are REELIX's own. onSave(values, logoFile | null | undefined): undefined = logo
 * unchanged, null = logo removed. Every channel makes Shorts and videos; length, music on/off and captions are picked each time a
 * video is created, never stored in the channel (the user, 19 Dec 2026).
 */
export default function ChannelForm({ channel, options, saving = false, error = "", onSave, onClose, startStep = 0 }) {
  const [step, setStep] = useState(startStep);
  const [v, setV] = useState(() => ({ ...blankChannel(), ...(channel || {}),
    musicMood: (options?.musicMoods || []).some((m) => m.id === channel?.musicMood) ? channel.musicMood : "" }));   // an older free-text mood is dropped
  const [logo, setLogo] = useState(undefined);   // undefined = keep, null = remove, File = new
  const [logoError, setLogoError] = useState("");
  const set = (patch) => setV((o) => ({ ...o, ...patch }));
  const logoUrl = useMemo(() => (logo instanceof File ? URL.createObjectURL(logo) : logo === null ? null : v.logo), [logo, v.logo]);
  const styles = (options?.styles || []).map((s) => ({ value: s.id, label: s.label }));
  const looks = looksOf(options, v.style);
  const voices = (options?.voices || []).map((x) => ({ value: x.id, label: x.label || x.short }));
  const moods = options?.musicMoods || [];
  const mood = moods.find((m) => m.id === v.musicMood);
  const markets = options?.markets || [];
  const market = markets.find((m) => m.id === v.market);
  const pickLogo = ([f]) => {
    if (!f) return;
    if (f.size > MAX_LOGO) { setLogoError("The logo must be 2 MB or smaller."); return; }
    setLogoError(""); setLogo(f);
  };
  const canNext = step !== 0 || v.name.trim().length >= 2;
  const save = () => onSave({ name: v.name.trim(), niche: v.niche, nicheWords: v.nicheWords, language: v.language, audience: v.audience, tone: v.tone,
    hookStyle: v.hookStyle, endingStyle: v.endingStyle, style: v.style, look: v.look, voice: v.voice, musicMood: v.musicMood, market: v.market }, logo);

  const footer = (
    <>
      {error && <span className="channel-form__error">{error}</span>}
      <span className="grow" />
      {step > 0 && <Button icon={ArrowLeft} onClick={() => setStep(step - 1)}>Back</Button>}
      {step < STEPS.length - 1
        ? <Button variant="primary" iconRight={ArrowRight} disabled={!canNext} onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1].toLowerCase()}</Button>
        : <Button variant="primary" icon={Check} disabled={saving || v.name.trim().length < 2} onClick={save}>{saving ? "Saving..." : channel ? "Save channel" : "Create channel"}</Button>}
    </>
  );

  return (
    <Modal size="md" onClose={onClose} footer={footer} title={channel ? `Edit ${channel.name}` : "New channel"} subtitle={<Steps steps={STEPS} current={step} />}>
      {step === 0 && (
        <div className="channel-form">
          <div className="channel-form__logo">
            <Avatar src={logoUrl} name={v.name || "?"} size="lg" />
            <FileDrop compact multiple={false} max={1} accept="image/png,image/jpeg,image/webp" label="Logo: drop a picture here, or" button="Choose logo"
              hint="PNG, JPG or WebP, up to 2 MB. Square looks best." onFiles={pickLogo} />
            {logoUrl && <Button size="sm" icon={X} onClick={() => setLogo(null)}>Remove</Button>}
          </div>
          {logoError && <span className="channel-form__error">{logoError}</span>}
          <TextField label="Channel name" value={v.name} onChange={(name) => set({ name })} maxLength={60} autoFocus placeholder="e.g. Science Snacks" />
          <TextField label="Niche" value={v.niche} onChange={(niche) => set({ niche })} maxLength={200} placeholder="e.g. Everyday science: why things around you work the way they do"
            hint="What the channel is about. The script writer and Find ideas use it." />
          <TextField label="Niche search words" value={v.nicheWords} onChange={(nicheWords) => set({ nicheWords })} maxLength={200} placeholder="e.g. science facts, how things work, kitchen science"
            hint="Comma separated. Find ideas searches these when you give no topic." />
          <TextField label="Audience" value={v.audience} onChange={(audience) => set({ audience })} maxLength={120} placeholder="e.g. curious teens and adults, 13+" />
          <Line label="Language" note={v.language === "hi" ? "Every video also gets its Hindi audio version. The main video is still made in English for now." : "Videos are made in English. A Hindi audio version is made only when you switch it on for a video."}>
            <Segmented label="Language" options={LANGUAGES} value={v.language} onChange={(language) => set({ language })} />
          </Line>
          <Line label="Made for" note={market ? `${market.units.split(".")[0]}. ${market.accent}. Trends from ${market.label}. Upload ${market.uploadTime}.` : "No country: units, spelling and trends are not tied to one country."}>
            <Select flip label="Country the channel is made for" value={v.market || ""} onChange={(m) => set({ market: m })}
              options={[{ value: "", label: "Any country" }, ...markets.map((m) => ({ value: m.id, label: m.label }))]} />
          </Line>
        </div>
      )}
      {step === 1 && (
        <div className="channel-form">
          <p className="muted channel-form__note">How the scripts of this channel talk. Leave a box empty to use REELIX&apos;s usual way (config/voice.md).</p>
          <TextField label="Tone" value={v.tone} onChange={(tone) => set({ tone })} multiline rows={2} maxLength={300}
            placeholder="e.g. Bright, friendly storyteller. Funny comparisons. Never formal, never a lecture." />
          <TextField label="Hook style" value={v.hookStyle} onChange={(hookStyle) => set({ hookStyle })} multiline rows={2} maxLength={300}
            placeholder="e.g. Open by breaking a common belief, then ask the question the video answers." />
          <TextField label="Ending style" value={v.endingStyle} onChange={(endingStyle) => set({ endingStyle })} multiline rows={2} maxLength={300}
            placeholder="e.g. End on one line the viewer takes home, tied back to the first line." />
        </div>
      )}
      {step === 2 && (
        <div className="channel-form">
          <p className="muted channel-form__note">Filled in when you create a Short or video; you can still change them there. Length, music and captions are picked each time.</p>
          <Line label="Style"><Segmented label="Style" options={styles} value={v.style} onChange={(style) => set({ style, look: looksOf(options, style).some((l) => l.value === v.look) ? v.look : "" })} /></Line>
          <Line label="Look">
            <Select label="Look" value={v.look} onChange={(look) => set({ look })} options={[{ value: "", label: "Pick when creating" }, ...looks]} />
          </Line>
          <Line label="Voice">
            <Select label="Voice" value={v.voice} onChange={(voice) => set({ voice })} options={[{ value: "", label: "Pick when creating" }, ...voices]} />
          </Line>
          <Line label="Music mood" note={mood ? "" : "Each video gets music that fits its own story."}>
            <Select flip label="Music mood" value={v.musicMood} onChange={(musicMood) => set({ musicMood })}
              options={[{ value: "", label: "Fits each story" }, ...moods.map((m) => ({ value: m.id, label: m.label }))]} />
          </Line>
          {mood && (mood.sample
            ? <AudioPlayer key={mood.id} src={mood.sample} name={`${mood.label} sample`} caption={`${mood.about}. Every video of this channel that has music gets music like this.`} />
            : <p className="muted channel-form__note">No sample of this mood yet (REELIX: python3 tools/music_samples.py).</p>)}
        </div>
      )}
    </Modal>
  );
}
