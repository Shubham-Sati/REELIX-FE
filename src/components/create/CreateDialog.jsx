import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Button, EmptyState, Modal, Segmented, Skeleton, Steps, TextField } from "@/components/ui";
import { LOOKS } from "@/data/looks";
import { useCreateOptions } from "@/hooks/useStudio";
import { useCurrentChannel } from "@/hooks/useChannels";
import { closeDialog, selectAction, selectDraft, startRun } from "@/redux/studioSlice";
import { estimateText } from "@/services/estimateService";
import { EMPTY_PATH, completePath, resolvePath } from "@/services/treeService";
import slug, { freeName } from "@/utils/slug";
import LookTree from "./LookTree";
import VoicePicker from "./VoicePicker";
import "./create.css";

const lengthText0 = (sec) => (sec >= 120 ? `${+(sec / 60).toFixed(1)} minutes` : `${sec} seconds`);
const STEPS = ["Title and description", "Style and look", "Voice"];
const CAPTIONS = [{ value: "off", label: "Off" }, { value: "on", label: "On" }];
const CLIPS = [{ value: "off", label: "Off" }, { value: "on", label: "On" }];
const MUSIC = [{ value: "on", label: "On" }, { value: "off", label: "Off" }];
const HINDI = [{ value: "off", label: "Off" }, { value: "on", label: "On" }];   // Hindi audio version: off unless switched on (the user, 20 Dec 2026)

/**
 * Create a Short or a Video: the same questions as `reelix <name>` in the terminal.
 * Step 1: title + description, Short or Video, and how long (a Short: 30 / 60 / 90 / 120 seconds; a video: about 2.5 / 5 / 10 minutes
 * or your own number of minutes), and captions on the video (off by default, like `reelix` without --captions). Step 2: pick style, 2D / 3D and look in the tree. Step 3: pick the voice engine and the narrator voice (VoicePicker: every voice says the same 4 feeling lines). Then Start.
 * Esc, the X or a click outside closes it. What was typed is kept, so opening it again carries on where you were.
 * `idea` (a saved idea) fills in step 1 and pre-picks its style in the tree; everything can still be changed.
 * An idea that already has a video can be made again: the new one gets the next free name (name-2, name-3 ...).
 * The open channel (19 Dec 2026): the video is made for it. A channel of its own fills in its style, look and voice; they can
 * still be changed. Length, music and captions are always picked here (the user, 19 Dec 2026). The Default channel fills in nothing.
 */
export default function CreateDialog({ format: firstFormat, idea }) {
  const dispatch = useDispatch();
  const { data, status, error } = useCreateOptions();
  const action = useSelector(selectAction);
  const [step, setStep] = useState(0);
  const draft = useSelector(selectDraft);
  const channel = useCurrentChannel();
  const own = channel.isDefault ? null : channel;   // a channel of its own (Default = no settings)
  const hindiForced = own?.language === "hi";   // a Hindi channel always gets the Hindi audio (as reelix does)
  // length: null = the format's first (default) length; a preset id; or "custom" with customMin (minutes, videos only)
  const [form, setForm] = useState({ title: idea ? idea.title : draft?.title || "", about: idea ? idea.about : draft?.about || "", format: firstFormat, length: null, customMin: "", captions: false, music: true, hindi: null, clips: false, clipCount: "", voice: own?.voice || null, narrator: null });
  // Hindi audio: what the user picked, else the channel country's default (config/markets.json hindiAudio; none = off)
  const hindiOn = hindiForced || (form.hindi ?? (data?.markets || []).find((m) => m.id === own?.market)?.hindiAudio === true);
  const [picked, setPath] = useState(null); // null = nothing clicked yet: an idea pre-picks its style, the channel its style and look
  const startPath = useMemo(() => {
    if (!data) return EMPTY_PATH;
    const style = idea?.style || own?.style;
    const look = own?.look && style === own.style ? own.look : null;
    const dim = look ? data.styles.find((s) => s.id === style)?.dims.find((d) => d.looks.some((l) => l.id === look))?.id : null;
    return style ? completePath(data.styles, { style, dim, look }) : EMPTY_PATH;
  }, [data, idea, own]);
  // the styles this format can use (a style may be made for some formats only; History chronicle: both since 22 Dec 2026)
  const styleList = useMemo(() => (data?.styles || []).filter((st) => !st.formats || st.formats.includes(form.format)), [data, form.format]);
  const path = ((p0) => (!p0.style || styleList.some((st) => st.id === p0.style) ? p0 : EMPTY_PATH))(picked || startPath);
  const [showErrors, setShowErrors] = useState(false);
  const close = () => dispatch(closeDialog(idea ? undefined : { draft: { title: form.title, about: form.about } }));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  // an untouched idea title keeps the idea's own folder name, so REELIX knows that idea has been made
  const ideaName = idea && form.title.trim() === idea.title ? freeName(idea.name, data?.names) : "";
  const again = Boolean(idea?.videos?.length); // this idea already has a video
  const name = ideaName || slug(form.title);
  const titleError = slug(form.title).length < 3 ? "Write a title of at least 3 letters."
    : data?.reserved.includes(name) ? `"${name}" is a reelix command, so it cannot be a video name.`
    : data?.names[name] === "finished" ? `A finished video is already named "${name}". Try another title.`
    : data?.names[name] === "started" ? `A video named "${name}" was started and not finished. Open it in the library and press Continue.` : "";
  const aboutError = form.about.trim().length < 5 ? "Write a sentence about the video." : "";

  // how long: the lengths come from REELIX (config/formats.json); only a video can also take its own length
  const fmt = data?.formats[form.format];
  const isVideo = form.format === "video";
  const lengthId = form.length || fmt?.lengths[0]?.id || "";
  const preset = fmt?.lengths.find((l) => l.id === lengthId);
  const [minSec, maxSec] = fmt?.targetSec || [0, 0];
  const customSec = Math.round(Number(form.customMin) * 60);
  const lengthSec = lengthId === "custom" ? customSec : preset?.sec || 0;
  const lengthError = lengthId === "custom" && !(customSec >= minSec && customSec <= maxSec) ? `Write a number of minutes from ${minSec / 60} to ${maxSec / 60}.` : "";
  // clips from the finished video: off unless switched on; the number must be possible for this length (REELIX config/clips.json)
  const CR = data?.clipRules;
  const clipMax = CR && lengthSec >= CR.minSourceSec ? Math.min(CR.maxClips, Math.floor(lengthSec / CR.secPerClip)) : 0;
  const clipCount = form.clipCount === "" ? Math.min(CR?.autoCount || 3, clipMax) : Number(form.clipCount);
  const wantClips = isVideo && form.clips;   // clips are for videos only, never Shorts
  const clipsError = !wantClips ? "" : !clipMax ? `A video of ${lengthText0(lengthSec)} is too short to cut clips from. Pick a longer length or switch clips off.`
    : !(Number.isInteger(clipCount) && clipCount >= 1 && clipCount <= clipMax) ? `This length can give 1 to ${clipMax} clips.` : "";
  const lengthText = isVideo ? `${+(lengthSec / 60).toFixed(1)} min` : `${lengthSec} s`;
  const lengthOptions = fmt ? [...fmt.lengths.map((l) => ({ value: l.id, label: isVideo ? `${+(l.sec / 60).toFixed(1)} min` : l.sec >= 90 ? `${l.sec} s (${+(l.sec / 60).toFixed(1)} min)` : `${l.sec} s` })), ...(fmt.custom ? [{ value: "custom", label: "Custom" }] : [])] : [];

  const formats = data ? Object.entries(data.formats).map(([value, f]) => ({ value, label: `${f.label} · ${f.width > f.height ? "16:9" : "9:16"}` })) : [];
  const chosen = useMemo(() => { const r = resolvePath(data?.styles || [], path); return { s: r.style, d: r.dim, l: r.look }; }, [data, path]);
  const pathText = [fmt && `${fmt.label} · ${lengthText}${form.captions ? " · captions" : ""}${wantClips && !clipsError ? ` · ${clipCount} clips` : ""}${form.music ? "" : " · no music"}${hindiOn ? " · Hindi audio" : ""}`, chosen.s?.label, chosen.d?.label, chosen.l && (LOOKS[chosen.l.id]?.name || chosen.l.label)].filter(Boolean).join("  ›  ");

  const next = () => { setShowErrors(true); if (!titleError && !aboutError && !lengthError && !clipsError) setStep(1); };
  // step 3: who speaks (REELIX config/voices.json); form.voice null = the default one
  const voices = data?.voices || [];
  const voiceId = form.voice || (path.look && resolvePath(data?.styles || [], path).look?.narrator && resolvePath(data.styles, path).look.voice) || voices.find((v) => v.default)?.id || voices[0]?.id;
  const voiceChoice = voices.find((v) => v.id === voiceId);
  const narrators = voiceChoice?.narrators || [];   // every voice of this engine (Qwen narrators or Kokoro voices), or Auto (the script writer picks)
  const market = (data?.markets || []).find((m) => m.id === own?.market);   // the channel's country: its accent marks "fits US"
  const narratorId = narrators.some((n) => n.id === form.narrator) ? form.narrator : null;
  const start = () => dispatch(startRun({ ...(ideaName ? { name: ideaName } : {}), ...(idea ? { fromIdea: idea.name } : {}), title: form.title.trim(), about: form.about.trim(), format: form.format, length: lengthId === "custom" ? String(customSec) : lengthId, style: path.style, look: path.look, captions: form.captions, music: form.music, hindi: hindiOn, clips: wantClips ? clipCount : 0, voice: voiceId, ...(narratorId ? { narrator: narratorId } : {}), channel: channel.id }));

  const footer = step === 0 ? (
    <>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <span className="grow" />
      <Button variant="primary" iconRight={ArrowRight} onClick={next} disabled={!data}>Next: choose the look</Button>
    </>
  ) : step === 1 ? (
    <>
      <Button icon={ArrowLeft} onClick={() => setStep(0)}>Back</Button>
      <div className="create-path grow">
        <strong>{pathText}</strong>
        <span>{path.look ? `${chosen.l.hint}${estimateText(path.look, form.format, lengthSec) ? ` · takes ${estimateText(path.look, form.format, lengthSec)}` : ""}` : "Pick a box in every row to light up the full path."}</span>
      </div>
      <Button variant="primary" iconRight={ArrowRight} onClick={() => setStep(2)} disabled={!path.look}>Next: choose the voice</Button>
    </>
  ) : (
    <>
      <Button icon={ArrowLeft} onClick={() => setStep(1)}>Back</Button>
      <div className="create-path grow">
        <strong>{pathText}{voiceChoice ? `  ›  ${voiceChoice.short}${narrators.length ? ` · ${narrators.find((n) => n.id === narratorId)?.name || "Auto narrator"}` : ""}` : ""}</strong>
        <span>{action.error ? <span className="create-error">{action.error}</span> : path.look ? `${chosen.l.hint}${estimateText(path.look, form.format, lengthSec, voiceChoice?.secPerLine) ? ` · takes ${estimateText(path.look, form.format, lengthSec, voiceChoice?.secPerLine)}` : ""}` : "Pick a box in every row to light up the full path."}</span>
      </div>
      <Button variant="primary" icon={Sparkles} onClick={start} disabled={!path.look || action.status === "working"}>
        {action.status === "working" ? "Starting" : `Start making this ${form.format === "video" ? "video" : "Short"}`}
      </Button>
    </>
  );

  return (
    <Modal size={step === 0 ? "md" : "xl"} onClose={close} footer={footer}
      title={`Create ${again ? "another" : "a"} ${form.format === "video" ? "video" : "Short"}${idea ? " from an idea" : ""}${own ? ` for ${own.name}` : ""}`} subtitle={<Steps steps={STEPS} current={step} />}>
      {status === "error" && <EmptyState title="Cannot read the REELIX settings" text={error} />}
      {!data && status !== "error" && <Skeleton height={220} radius="var(--radius-lg)" />}

      {data && step === 0 && (
        <div className="create-form">
          {again && (
            <p className="create-note">
              This idea already has {idea.videos.length === 1 ? "a video" : `${idea.videos.length} videos`}. A new one will be made next to {idea.videos.length === 1 ? "it" : "them"}; nothing is replaced.
              Pick a different look in the next step to compare.
            </p>
          )}
          <TextField label="Title" value={form.title} onChange={(title) => set({ title })} maxLength={90} autoFocus placeholder="e.g. How glass is made from sand"
            error={showErrors ? titleError : ""} hint={name ? `Folder name: ${name}` : "A short name for the video. It also becomes the folder name."}
            onKeyDown={(e) => { if (e.key === "Enter") next(); }} />
          <TextField label="Description" value={form.about} onChange={(about) => set({ about })} multiline rows={4} maxLength={900}
            placeholder="What should this video be about? e.g. How the hot air balloon was invented, and why a sheep flew first."
            error={showErrors ? aboutError : ""} hint="One or two sentences. The script writer researches the facts from this." />
          <div className="create-form__row">
            <span className="create-form__label">Format</span>
            <Segmented label="Format" options={formats} value={form.format} onChange={(format) => set({ format, length: null, customMin: "" })} />
            <span className="muted">{isVideo ? "Landscape (YouTube)" : "Vertical (Shorts, Reels)"}</span>
          </div>
          <div className="create-form__row">
            <span className="create-form__label">Length</span>
            <Segmented label="Length" options={lengthOptions} value={lengthId} onChange={(length) => set({ length })} />
            <span className="muted">{lengthId === "custom" ? "Your own length, in minutes" : preset?.hint}</span>
          </div>
          {lengthId === "custom" && (
            <TextField label="Length in minutes" value={form.customMin} onChange={(customMin) => set({ customMin })} inputMode="decimal" placeholder="e.g. 7"
              error={showErrors || form.customMin ? lengthError : ""} hint={`From ${minSec / 60} to ${maxSec / 60} minutes. The longer it is, the deeper the research and the longer it takes to make.`}
              onKeyDown={(e) => { if (e.key === "Enter") next(); }} />
          )}
          <div className="create-form__row">
            <span className="create-form__label">Captions</span>
            <Segmented label="Captions on the video" options={CAPTIONS} value={form.captions ? "on" : "off"} onChange={(v) => set({ captions: v === "on" })} />
            <span className="muted">{form.captions ? "Spoken words shown at the bottom of the video" : "No words drawn on the video"}</span>
          </div>
          <div className="create-form__row">
            <span className="create-form__label">Music</span>
            <Segmented label="Background music" options={MUSIC} value={form.music ? "on" : "off"} onChange={(v) => set({ music: v === "on" })} />
            <span className="muted">{form.music ? "Quiet background music under the voice" : "Voice and sound effects only, no music"}</span>
          </div>
          <div className="create-form__row">
            <span className="create-form__label">Hindi audio</span>
            <Segmented label="Hindi audio version" options={HINDI} value={hindiOn ? "on" : "off"} onChange={(v) => { if (!hindiForced) set({ hindi: v === "on" }); }} />
            <span className="muted">{hindiForced ? "This channel speaks Hindi, so the video is always made in Hindi" : hindiOn ? "A Hindi script and a Hindi voice version are made at the end (adds about 6-10 minutes)" : "English only, no Hindi version"}</span>
          </div>
          {isVideo && <div className="create-form__row">
            <span className="create-form__label">Clips</span>
            <Segmented label="Cut clips from the finished video" options={CLIPS} value={form.clips ? "on" : "off"} onChange={(v) => set({ clips: v === "on" })} />
            <span className="muted">{form.clips ? "The strongest moments are cut into vertical clips at the end" : "No clips are cut"}</span>
          </div>}
          {wantClips && (
            <TextField label="How many clips" value={form.clipCount === "" ? String(clipCount || "") : form.clipCount} onChange={(clipCount) => set({ clipCount })} inputMode="numeric" placeholder="e.g. 3"
              error={clipsError} hint={clipMax ? `This length can give 1 to ${clipMax} clips.` : ""} onKeyDown={(e) => { if (e.key === "Enter") next(); }} />
          )}
        </div>
      )}

      {data && step === 2 && (
        <VoicePicker voices={voices} voiceId={voiceId} narratorId={narratorId} sampleLines={data.voiceSampleLines || []}
          recommended={voiceId === chosen.l?.voice ? chosen.l?.narrator : null} marketAccent={market?.accent || ""} marketName={market ? market.id.toUpperCase() : ""}
          onVoice={(voice) => set({ voice })} onNarrator={(narrator) => set({ narrator })} />
      )}

      {data && step === 1 && (
        <div className="create-tree">
          <p className="create-tree__hint">
            Click a box to choose it. Clicking a look at the bottom picks its whole path in one go.
            {form.format === "video" && " The samples are Shorts: they only show the look, your video will be 16:9."}
          </p>
          <LookTree styles={styleList} rootLabel={form.title.trim()} rootNote={formats.find((f) => f.value === form.format)?.label} value={path} onChange={setPath} />
        </div>
      )}
    </Modal>
  );
}
