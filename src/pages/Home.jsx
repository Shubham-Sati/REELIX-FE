import { useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ArrowRight, Clapperboard, ListOrdered, Play, Plus } from "lucide-react";
import Logo from "@/components/layout/Logo";
import ThemeToggle from "@/components/settings/ThemeToggle";
import { Badge, Button, LoopVideo, PhoneFrame, Reveal } from "@/components/ui";
import LookTreeDemo from "@/components/create/LookTreeDemo";
import { useCreateOptions } from "@/hooks/useStudio";
import { PIPELINE_STORY, STEP_ICONS } from "@/data/pipeline";
import { NAV } from "@/data/nav";   // the same links as the sidebar, so the two never differ
import { lookName } from "@/data/looks";
import { useVideos } from "@/hooks/useLibrary";
import useCountUp from "@/hooks/useCountUp";
import useInView from "@/hooks/useInView";
import { selectAllStats } from "@/redux/librarySlice";
import { showcase } from "@/services/libraryService";
import { formatScore } from "@/utils/format";
import "./Home.css";

const HEADLINE = [["Every", "video", "you", "made."], ["Every", "step", "that", "made", "it."]];

function Counter({ value, label, suffix = "", start }) {
  const n = useCountUp(value, start);
  return (
    <div className="home-stat">
      <span className="home-stat__value num">{Math.round(n).toLocaleString("en-GB")}{suffix}</span>
      <span className="home-stat__label">{label}</span>
    </div>
  );
}

export default function Home() {
  const { items } = useVideos({ all: true });   // the landing page shows every channel
  const options = useCreateOptions();
  const stats = useSelector(selectAllStats);
  const heroRef = useRef(null);
  const statsRef = useRef(null);
  const statsSeen = useInView(statsRef, { once: true });
  const phones = useMemo(() => showcase(items, 5), [items]);
  const reel = useMemo(() => items.filter((v) => v.poster), [items]);
  const latest = phones[0];
  const middle = Math.floor(phones.length / 2);

  // the phones lean a little toward the mouse
  const onMove = (e) => {
    const box = heroRef.current.getBoundingClientRect();
    heroRef.current.style.setProperty("--mx", ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
    heroRef.current.style.setProperty("--my", ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
  };

  let word = 0;
  return (
    <div className="home">
      <header className="home-nav">
        <Logo />
        <nav className="home-nav__links" aria-label="Main">
          {NAV.map((n) => <Link key={n.to} to={n.to} aria-current={n.to === "/" ? "page" : undefined}>{n.label}</Link>)}
        </nav>
        <span className="grow" />
        <ThemeToggle />
        <Button variant="primary" to="/library" iconRight={ArrowRight}>Open library</Button>
      </header>

      <section className="home-hero" ref={heroRef} onMouseMove={onMove}>
        <div className="home-aurora" aria-hidden="true"><span /><span /><span /></div>
        <div className="home-grid" aria-hidden="true" />

        <div className="home-hero__copy">
          <Badge tone="primary" className="home-rise" style={{ "--i": 0 }}>Local video studio · runs on this Mac</Badge>
          <h1 className="home-title">
            {HEADLINE.map((line, l) => (
              <span key={l} className={l === 1 ? "home-title__line is-accent" : "home-title__line"}>
                {line.map((w) => <span key={`${l}${w}${word}`} className="home-title__word" style={{ "--i": word++ }}>{w}&nbsp;</span>)}
              </span>
            ))}
          </h1>
          <p className="home-lead home-rise" style={{ "--i": 6 }}>
            Watch every Short and video REELIX has made, and open any of them to see the script, storyboard, pictures, voice, music and clips in the order they were made.
          </p>
          <div className="row-wrap home-rise" style={{ "--i": 8 }}>
            <Button variant="primary" size="lg" to="/library?create=short" icon={Plus}>Create a Short</Button>
            <Button size="lg" to="/library" icon={Clapperboard}>Open the library</Button>
            {latest && <Button variant="ghost" size="lg" to={`/library/${latest.id}`} icon={ListOrdered}>See a video step by step</Button>}
          </div>
        </div>

        <div className="home-fan" style={{ "--count": phones.length || 5 }}>
          {(phones.length ? phones : Array.from({ length: 5 }, () => null)).map((v, i) => (
            <Link key={v?.id || i} to={v ? `/library/${v.id}` : "/library"} className="home-fan__item" style={{ "--k": i - middle, "--d": `${i * 0.5}s` }} aria-label={v ? `Open ${v.title}` : "Open the library"}>
              <PhoneFrame>
                {v && <LoopVideo src={v.video} poster={v.poster} active={Math.abs(i - middle) <= 1} />}
                {v && (
                  <span className="home-fan__meta">
                    <strong>{v.title}</strong>
                    <span>{lookName(v.look)} · {formatScore(v.score)}</span>
                  </span>
                )}
                <span className="home-fan__play"><Play size={14} aria-hidden="true" /></span>
              </PhoneFrame>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-stats" ref={statsRef} aria-label="Totals">
        <Counter start={statsSeen} value={stats.videos} label="videos made" />
        <Counter start={statsSeen} value={stats.pictures} label="pictures drawn" />
        <Counter start={statsSeen} value={stats.clips} label="clips animated" />
        <Counter start={statsSeen} value={stats.seconds} suffix="s" label="of finished video" />
      </section>

      <section className="home-section">
        <Reveal>
          <p className="home-eyebrow">The pipeline</p>
          <h2 className="home-h2">From one line to a finished Short</h2>
          <p className="home-sub">Each step saves its work in the video folder. FE-Reelix shows those files in the same order.</p>
        </Reveal>
        <Reveal delay={120}>
          <ol className="home-pipe" style={{ "--steps": PIPELINE_STORY.length }}>
            {PIPELINE_STORY.map((s, i) => {
              const Icon = STEP_ICONS[s.key];
              return (
                <li key={s.key} className="home-pipe__step" style={{ "--i": i }}>
                  <span className="home-pipe__icon"><Icon size={16} aria-hidden="true" /></span>
                  <strong>{s.label}</strong>
                  <span>{s.text}</span>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </section>

      {options.data?.styles.length > 0 && (
        <section className="home-section home-section--tree">
          <Reveal>
            <p className="home-eyebrow">What you can make</p>
            <h2 className="home-h2">Every kind of video, one tree</h2>
            <p className="home-sub">Pick a style, then 2D or 3D, then a look. Each look plays a sample so you know what you will get.</p>
          </Reveal>
          <Reveal delay={120}>
            <LookTreeDemo styles={options.data.styles} />
          </Reveal>
          <div className="row-wrap home-tree__actions">
            <Button variant="primary" size="lg" to="/library?create=short" icon={Plus}>Create a Short</Button>
            <Button size="lg" to="/library?create=video" icon={Plus}>Create a video</Button>
          </div>
        </section>
      )}

      {reel.length > 0 && (
        <section className="home-section home-section--wide">
          <Reveal>
            <p className="home-eyebrow">The shelf</p>
            <h2 className="home-h2">Made so far</h2>
          </Reveal>
          <div className="home-reel">
            <div className="home-reel__track" style={{ "--n": reel.length }}>
              {[...reel, ...reel].map((v, i) => (
                <Link key={`${v.id}-${i}`} to={`/library/${v.id}`} className="home-reel__card" aria-hidden={i >= reel.length} tabIndex={i >= reel.length ? -1 : 0}>
                  <img src={v.poster} alt="" loading="lazy" />
                  <span className="home-reel__meta"><strong>{v.title}</strong><span>{lookName(v.look)}</span></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="home-cta">
        <Reveal>
          <h2 className="home-h2">No more opening the repo to find a file</h2>
          <p className="home-sub">Videos, stories and experiments, one click away.</p>
          <Button variant="primary" size="lg" to="/library" iconRight={ArrowRight}>Open the library</Button>
        </Reveal>
      </section>

      <footer className="home-foot">
        <Logo />
        <span>Reads REELIX/videos and REELIX/docs/experiments. Never changes them.</span>
      </footer>
    </div>
  );
}
