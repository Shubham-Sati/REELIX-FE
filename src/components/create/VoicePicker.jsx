import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Heart, Pause, Play, RotateCcw, Sparkles, Star, Volume2, X } from "lucide-react";
import { Avatar, Badge, Button, SearchInput, Segmented } from "@/components/ui";
import cn from "@/utils/cn";
import { formatDuration } from "@/utils/format";
import "./voicePicker.css";

/**
 * Voice step (22 Dec 2026, the user picked Option A of REELIX docs/experiments/2026-12-22-voice-picker-ui): 3 engine tabs on top,
 * then every voice of that engine as a card (filters: women / men, accent, search). Auto (the script writer picks) comes first.
 * Each voice says the same 4 lines (warm, excited, sad, curious; REELIX config/voices.json sampleLines, made by tools/voice_samples.py).
 * Picking a card (or its Play button) plays all 4 in a row; the "Now playing" panel shows the lines, lights up the one being spoken and plays one line on click.
 */
const NOTE = { qwen: "most natural" };
const ICON = { classic: Volume2, chatterbox: Heart, qwen: Star };
const sec = (s) => (Number.isFinite(s) && s > 0 ? formatDuration(s) : "");
const radioKeys = (fn) => (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } };

export default function VoicePicker({ voices, voiceId, narratorId, sampleLines = [], marketAccent = "", marketName = "", recommended = null, onVoice, onNarrator }) {
  const engine = voices.find((v) => v.id === voiceId);
  const people = useMemo(() => engine?.narrators || [], [engine]);
  const [gender, setGender] = useState("all");
  const [accent, setAccent] = useState("all");
  const [query, setQuery] = useState("");
  const audio = useRef(null);
  const [play, setPlay] = useState(null);   // { id, line, all, paused, done }
  const [time, setTime] = useState({ at: 0, len: 0 });
  const [lens, setLens] = useState({});     // `${engine}:${id}:${i}` -> seconds, learned as lines play
  const fits = (n) => !!n.accent && marketAccent.toLowerCase().includes(n.accent.toLowerCase());
  const accents = useMemo(() => [...new Set(people.map((n) => n.accent).filter(Boolean))], [people]);
  const q = query.trim().toLowerCase();
  const shown = people
    .filter((n) => (gender === "all" || n.gender === gender) && (accent === "all" || n.accent === accent))
    .filter((n) => !q || `${n.name} ${n.label} ${n.accent} ${n.gender === "female" ? "woman" : "man"} ${n.from || ""}`.toLowerCase().includes(q))
    .sort((a, b) => (b.id === recommended) - (a.id === recommended) || fits(b) - fits(a));
  const playing = play && !play.old && people.find((n) => n.id === play.id);

  const stop = () => { audio.current?.pause(); setPlay(null); };
  useEffect(() => () => audio.current?.pause(), []);   // leaving the step stops the sound
  useEffect(() => { audio.current?.pause(); setPlay(null); setGender("all"); setAccent("all"); setQuery(""); }, [voiceId]);   // another engine: start clean

  const nextLine = (n, line) => n.feel.findIndex((f, i) => f && i > line);
  const start = (n, line, all) => {
    if (!n.feel?.[line]) { const nx = all ? nextLine(n, line) : -1; if (nx >= 0) start(n, nx, all); else setPlay(null); return; }
    if (!audio.current) audio.current = new Audio();
    const a = audio.current, key = `${voiceId}:${n.id}:${line}`;
    a.onloadedmetadata = () => setLens((l) => ({ ...l, [key]: a.duration }));
    a.ontimeupdate = () => setTime({ at: a.currentTime, len: a.duration || 0 });
    a.onended = () => { const nx = all ? nextLine(n, line) : -1; if (nx >= 0) start(n, nx, true); else setPlay((p) => p && { ...p, paused: true, done: true }); };
    a.src = n.feel[line]; a.play().catch(() => {});
    setTime({ at: 0, len: 0 }); setPlay({ id: n.id, line, all, paused: false, done: false });
  };
  const toggle = (n) => {
    if (play?.id === n.id && !play.done) {
      if (play.paused) { audio.current.play().catch(() => {}); setPlay({ ...play, paused: false }); } else { audio.current.pause(); setPlay({ ...play, paused: true }); }
    } else if (n.feel?.some(Boolean)) start(n, 0, true); else if (n.sample) playOld(n);
  };
  // picking a voice also plays its 4 lines (the user, 22 Dec 2026); picking the one already playing does not restart it
  const choose = (n) => { onNarrator(n.id); if (!(play?.id === n.id && !play.done)) { if (n.feel?.some(Boolean)) start(n, 0, true); else if (n.sample) playOld(n); } };
  // a voice whose 4 lines are not made yet plays its one older clip (the Qwen narrators' opening line)
  const playOld = (n) => {
    if (!audio.current) audio.current = new Audio();
    const a = audio.current; a.onloadedmetadata = null; a.ontimeupdate = () => setTime({ at: a.currentTime, len: a.duration || 0 });
    a.onended = () => setPlay((p) => p && { ...p, paused: true, done: true });
    a.src = n.sample; a.play().catch(() => {}); setTime({ at: 0, len: 0 }); setPlay({ id: n.id, line: -1, old: true, paused: false, done: false });
  };
  const total = (n) => sampleLines.reduce((s, _, i) => s + (lens[`${voiceId}:${n.id}:${i}`] || 0), 0);
  const isOn = (n) => play?.id === n.id && !play.paused;

  return (
    <div className="vp">
      <div className="vp-tabs" role="radiogroup" aria-label="Voice engine">
        {voices.map((v, i) => {
          const Icon = ICON[v.id] || Volume2, rank = [...voices].sort((a, b) => (a.secPerLine || 0) - (b.secPerLine || 0)).findIndex((x) => x.id === v.id);
          return (
            <div key={v.id} role="radio" aria-checked={v.id === voiceId} tabIndex={0} className={cn("vp-tab", v.id === voiceId && "is-on")}
              onClick={() => onVoice(v.id)} onKeyDown={radioKeys(() => onVoice(v.id))} data-i={i}>
              <span className={cn("vp-tab__icon", `vp-tab__icon--${v.id}`)} aria-hidden="true"><Icon size={16} /></span>
              <span className="vp-tab__body">
                <span className="vp-tab__name"><strong>{v.label}</strong>{NOTE[v.id] && <Badge tone="warning" icon={Star}>{NOTE[v.id]}</Badge>}{v.default && <Badge>default</Badge>}</span>
                <span className="vp-tab__hint">{v.hint}</span>
                <span className="vp-meter" title={`Speed: ${["fastest", "medium", "slowest"][Math.min(2, rank)]}`}>{[0, 1, 2].map((k) => <i key={k} className={k <= rank ? "is-full" : ""} />)}</span>
              </span>
            </div>
          );
        })}
      </div>

      {people.length > 0 && (
        <div className="vp-bar">
          <Segmented label="Women or men" value={gender} onChange={setGender} options={[
            { value: "all", label: `All ${people.length}` },
            { value: "female", label: `Women ${people.filter((n) => n.gender === "female").length}` },
            { value: "male", label: `Men ${people.filter((n) => n.gender === "male").length}` }]} />
          {accents.length > 1 && <Segmented label="Accent" value={accent} onChange={setAccent} options={[{ value: "all", label: "Any accent" }, ...accents.map((a) => ({ value: a, label: a }))]} />}
          <SearchInput className="vp-search" value={query} onChange={setQuery} placeholder="Search voices" />
        </div>
      )}

      <div className="vp-grid" role="radiogroup" aria-label="Narrator voice">
        <div role="radio" aria-checked={!narratorId} tabIndex={0} className={cn("vp-card", "vp-card--auto", !narratorId && "is-on")} onClick={() => onNarrator(null)} onKeyDown={radioKeys(() => onNarrator(null))}>
          <span className="vp-check">{!narratorId && <Check size={12} aria-hidden="true" />}</span>
          <div className="vp-card__top"><span className="vp-auto" aria-hidden="true"><Sparkles size={16} /></span><div><strong>Auto</strong><div className="vp-tags"><Badge>{recommended ? "the recommended voice" : "script writer picks"}</Badge></div></div></div>
          <p className="vp-card__note">{recommended ? `Uses ${people.find((n) => n.id === recommended)?.name || "the voice made for this look"}. Characters speak with their own voices.` : "A fitting narrator for this story, chosen by the script writer."}</p>
        </div>
        {shown.map((n) => {
          const on = n.id === narratorId, me = play?.id === n.id, len = total(n);
          return (
            <div key={n.id} role="radio" aria-checked={on} tabIndex={0} className={cn("vp-card", on && "is-on", isOn(n) && "is-playing")} onClick={() => choose(n)} onKeyDown={radioKeys(() => choose(n))}>
              <span className="vp-check">{on && <Check size={12} aria-hidden="true" />}</span>
              <div className="vp-card__top">
                <Avatar name={n.name} size="lg" />
                <div>
                  <strong>{n.name}</strong>
                  <div className="vp-tags">
                    <Badge>{n.gender === "female" ? "Woman" : "Man"}</Badge>
                    {n.accent && <Badge tone={fits(n) ? "success" : "neutral"}>{n.accent}</Badge>}
                    {n.id === recommended && <Badge tone="success" icon={Star}>recommended</Badge>}
                    {fits(n) && marketName && <Badge tone="warning" icon={Star}>fits {marketName}</Badge>}
                  </div>
                </div>
              </div>
              {n.from && <p className="vp-card__note" title={n.design}>Used in: {n.from.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " ")}</p>}
              {n.feel?.some(Boolean) ? (
                <div className="vp-row">
                  <Button size="sm" variant={isOn(n) ? "secondary" : "primary"} icon={isOn(n) ? Pause : Play} aria-label={isOn(n) ? `Pause ${n.name}` : `Play ${n.name}`}
                    onClick={(e) => { e.stopPropagation(); toggle(n); }} />
                  <span className="vp-dots" aria-hidden="true">
                    {sampleLines.map((l, i) => <i key={i} title={l.emotion} className={me ? (i < play.line || play.done ? "is-done" : i === play.line ? "is-now" : "") : ""} />)}
                  </span>
                  <span className="vp-time">{me && !play.done ? `line ${play.line + 1} of ${sampleLines.length}` : sec(len) || `${sampleLines.length} lines`}</span>
                </div>
              ) : n.sample ? (
                <div className="vp-row">
                  <Button size="sm" variant={isOn(n) ? "secondary" : "primary"} icon={isOn(n) ? Pause : Play} aria-label={isOn(n) ? `Pause ${n.name}` : `Play ${n.name}`}
                    onClick={(e) => { e.stopPropagation(); toggle(n); }} />
                  <span className="vp-time">{me && !play.done && time.len ? `${sec(time.at) || "0s"} / ${sec(time.len)}` : "older sample · 4 lines not made yet"}</span>
                </div>
              ) : <p className="vp-card__note">No sample yet.</p>}
            </div>
          );
        })}
      </div>
      {people.length > 0 && shown.length === 0 && <p className="vp-card__note">No voice matches these filters.</p>}

      {playing && (
        <div className="vp-now" aria-live="polite">
          <div className="vp-now__head">
            <Avatar name={playing.name} size="lg" />
            <div className="vp-now__title"><strong>{play.done ? "Last played" : "Now playing"}: {playing.name} · {engine.short}</strong><span>The same 4 lines for every voice, so you can compare how each one shows feelings.</span></div>
            <Button size="sm" variant={isOn(playing) ? "secondary" : "primary"} icon={isOn(playing) ? Pause : Play} aria-label={isOn(playing) ? "Pause" : "Play"} onClick={() => toggle(playing)} />
            <Button size="sm" icon={RotateCcw} onClick={() => start(playing, 0, true)}>Play again</Button>
            <Button size="sm" variant="ghost" icon={X} aria-label="Close" onClick={stop} />
          </div>
          <div className="vp-lines">
            {sampleLines.map((l, i) => {
              const now = play.line === i && !play.done, done = play.all && (i < play.line || play.done), len = lens[`${voiceId}:${playing.id}:${i}`], can = !!playing.feel?.[i];
              return (
                <div key={l.text} role="button" tabIndex={can ? 0 : -1} aria-disabled={!can} title="Play only this line"
                  className={cn("vp-line", now && "is-now", done && "is-done")} onClick={() => can && start(playing, i, false)} onKeyDown={radioKeys(() => can && start(playing, i, false))}>
                  <span className={cn("vp-line__feel", `vp-feel--${l.emotion}`)}>{i + 1} · {l.emotion[0].toUpperCase() + l.emotion.slice(1)}{now && !play.paused ? " · playing" : ""}</span>
                  <span className="vp-line__text">{l.text}</span>
                  <span className="vp-line__foot">
                    <span className="vp-line__bar"><i style={{ width: `${now && time.len ? (100 * time.at) / time.len : done ? 100 : 0}%` }} /></span>
                    <span className="vp-time">{now && time.len ? `${sec(time.at) || "0s"} / ${sec(time.len)}` : sec(len)}</span>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="vp-card__note">Click a line to hear only that feeling.{voiceId === "classic" ? " Classic has one tone, so its 4 lines sound alike; Expressive A and B change with the feeling." : ""}</p>
        </div>
      )}
    </div>
  );
}
