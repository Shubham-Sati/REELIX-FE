// Turns one video folder into the ordered list of pipeline steps, exactly as REELIX's cli/pipeline.mjs runs them.
// Each step carries "blocks" (kv, table, images, videos, audio, markdown, code, log, note); the UI draws a block with the
// matching shared component, so a new kind of output only needs a new block here.
import path from "node:path";
import { pictureTries } from "./tries.js";
import { readJson, readText, srtText, tail, exists, ls, dirs, stat, mediaUrl, IMAGE, VIDEO } from "./fsx.js";

export const PHASES = ["Write", "Pictures", "Sound", "Build and render", "Publish"];

const sec = (n) => (typeof n === "number" ? `${n.toFixed(2)} s` : "");
const speedText = (s) => {
  if (s == null || s === "") return "";
  if (Array.isArray(s)) return s.map((k) => (Array.isArray(k) ? `${k[1]}x` : String(k))).join(" → ");
  return String(s);
};
const plain = (v) => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));

const kv = (title, pairs) => { const items = pairs.filter(([, v]) => v !== "" && v != null).map(([k, v]) => [k, plain(v)]); return items.length ? { type: "kv", title, items } : null; };
const table = (title, columns, rows, extra = {}) => (rows.length ? { type: "table", title, columns, rows, ...extra } : null);
const media = (type, title, items, extra = {}) => (items.length ? { type, title, items, ...extra } : null);
const markdown = (title, text, extra = {}) => (text ? { type: "markdown", title, text, ...extra } : null);

export function videoSteps(root, id) {
  // picture tries (6 Dec 2026): each redrawn picture with all its tries, oldest first; the used one has the green border
  const tryBlock = (kind, title, only) => { const groups = pictureTries(root, id, kind).filter((g) => (only ? only.includes(g.name) : g.items.length > 1)); return groups.length ? { type: "tries", title, kind, videoId: id, items: groups } : null; };
  const dir = path.join(root, "videos", id);
  const u = (rel) => mediaUrl("videos", id, rel);
  const J = (rel) => readJson(path.join(dir, rel));
  const T = (rel) => readText(path.join(dir, rel));
  const has = (rel) => exists(path.join(dir, rel));
  const files = (rel, re) => ls(path.join(dir, rel), re);

  const brief = J("brief.json") || {};
  const script = J("script.json");
  const board = J("storyboard.json");
  const timeline = J("project/timeline.json");
  const lines = J("assets/lines.json");
  const cast = J("characters/cast.json") || {};
  const pics = brief.pictures !== false; // looks that draw pictures (painting, cartoon, AI motion)
  const wan = Boolean(brief.wan); // AI motion look

  // every storyboard shot by its file name (s<scene>_<k>)
  const shots = [];
  for (const sc of board?.scenes || []) (sc.shots || []).forEach((sh, k) => shots.push({ name: `s${sc.id}_${k}`, scene: sc.id, label: sc.label || "", ...sh }));
  const shotOf = Object.fromEntries(shots.map((s) => [s.name, s]));
  const see = (s) => s?.imagePrompt || s?.action || s?.brief3d || s?.text || "";
  const base = (f) => f.replace(/\.[a-z0-9]+$/i, "");

  const pictures = files("assets/images", IMAGE).filter((f) => !/_fg\./.test(f));
  const anchorNames = [...new Set([...(Array.isArray(board?.anchors) ? board.anchors.map((a) => (typeof a === "string" ? a : a?.shot || a?.name || "")) : []),
    ...(board?.anchors && !Array.isArray(board.anchors) ? Object.values(board.anchors).map((a) => (a && a.scene != null && a.shot != null ? `s${a.scene}_${a.shot}` : "")) : []), ...Object.values(cast).map((c) => c?.anchor)].filter(Boolean))];
  const img = (rel, caption) => ({ name: path.basename(rel), url: u(rel), caption: caption || "" });

  const steps = [];
  // `unfinished` = the step has started but its work is not complete (text says how far): it is then NOT shown as done
  const add = (key, phase, title, tool, applies, blocks, { log, outputs = [], skipWhy = "", summary = "", unfinished = "" } = {}) => {
    const logText = log ? tail(path.join(dir, "logs", log)) : null;
    const clean = blocks.filter(Boolean);
    if (logText) clean.push({ type: "log", title: `Log: logs/${log}`, text: logText });
    const made = outputs.filter(has);
    steps.push({
      key, phase, title, tool, n: steps.length + 1, log: log || null,
      status: !applies ? "skipped" : unfinished ? "missing" : clean.length ? "done" : "missing",
      note: !applies ? skipWhy : unfinished ? unfinished : clean.length ? "" : "Nothing from this step in the folder. The video was made before this step existed, or the step has not run yet.",
      summary: unfinished ? unfinished : applies && clean.length ? summary : "", outputs: made, blocks: applies ? clean : [],
    });
  };

  // ---------- Write ----------
  add("brief", 0, "Brief: what the video is about", "reelix questions", true, [
    kv("Answers", [["Name", brief.name], ["About", brief.about], ["Format", brief.format], ["Style", brief.styleLabel || brief.style], ["Look", brief.lookLabel || brief.look],
      ["Size", brief.width ? `${brief.width} x ${brief.height}, ${brief.fps || 30} fps` : ""], ["Target length", brief.targetSec ? `${brief.targetSec} s${brief.lengthLabel ? ` (${brief.lengthLabel.toLowerCase()})` : ""}` : ""],
      ["Picture model", pics ? brief.imageModel || "schnell" : ""], ["Look style line", brief.lookStyle], ["Created", brief.created]]),
  ], { outputs: ["brief.json", "brief.md"], summary: brief.lookLabel || "" });

  add("script", 0, "Research facts + write script", "script-writer agent", true, [
    script && kv("Script", [["Title", script.title], ["Hook", script.hook], ["Hook score", script.hookScore], ["Call to action", script.cta],
      ["Voices", script.voices ? Object.entries(script.voices).map(([k, v]) => `${k}: ${v}`).join(", ") : ""]]),
    script && table("Lines", ["#", "Scene", "Speaker", "Emotion", "Text"], (script.lines || []).map((l, i) => [i + 1, l.scene ?? "", l.speaker || "", l.emotion || "", l.text || ""]), { wide: "Text" }),
    markdown("Research", T("research.md"), { collapsed: true }),
  ], { log: "1-script.log", outputs: ["research.md", "script.json"], summary: script ? `${script.lines?.length || 0} lines` : "" });

  const hindi = J("script.hi.json");
  add("hindi", 0, "Hindi script (written for Hindi)", "hindi-script-writer agent", brief?.hindiAudio === true || !!hindi, [
    hindi && kv("Hindi script", [["Title", hindi.title], ["Lines", (hindi.lines || []).length], ["Words", (hindi.lines || []).reduce((n, l) => n + String(l.text || "").split(/\s+/).filter(Boolean).length, 0)]]),
    hindi && table("Lines", ["#", "Scene", "Emotion", "Text"], (hindi.lines || []).map((l, i) => [i + 1, l.scene ?? "", l.emotion || "", l.text || ""]), { wide: "Text" }),
  ], { log: "1b-hindi-script.log", outputs: ["script.hi.json"], skipWhy: "This video was made before the Hindi script was part of the pipeline, or with Hindi switched off", summary: hindi ? `${hindi.lines?.length || 0} lines` : "" });

  add("board", 0, "Storyboard (scenes, shots)", "storyboard-artist agent", true, [
    board && kv("Style", [["Style line", board.styleLine], ["Accent colour", board.accent], ["Font", board.font], ["Music prompt", board.musicPrompt]]),
    board && table("Characters", ["Name", "Look"], Object.entries(board.characters || {}).map(([n, look]) => [n, plain(look)]), { wide: "Look" }),
    table("Shots", ["Shot", "Label", "Engine", "What we see", "Camera / motion", "Speed", "Cast"],
      shots.map((s) => [s.name, s.label, s.engine || "image", see(s), s.motionPrompt || s.camera || s.motion || "", speedText(s.speed), (s.cast || []).join(", ")]), { wide: "What we see" }),
  ], { log: "2-storyboard.log", outputs: ["storyboard.json"], summary: shots.length ? `${board.scenes.length} scenes, ${shots.length} shots` : "" });

  const boardReview = J("board-review.json");   // P9 (30 Nov 2026): fresh-eyes check of the plan before any picture
  add("board-check", 0, "Check storyboard (visual types, pacing)", "reviewer + storyboard-artist agents", true, [
    boardReview && kv("Plan", [["Visual types", Object.entries(boardReview.mix || {}).map(([k, v]) => `${k} ${v}`).join(", ")], ["Shots showing the subject", boardReview.subjectShare != null ? `${Math.round(boardReview.subjectShare * 100)}%` : ""], ["Longest shot", boardReview.longestShotSec ? `${boardReview.longestShotSec} s` : ""], ["Notes", boardReview.notes || ""]]),
    boardReview && table("Fixes", ["Shot", "Problem", "Fix"], (boardReview.fixes || []).map((f) => [`s${f.scene}_${f.shot}`, f.problem || "", f.fix || ""]), { wide: "Fix" }),
  ], { log: "2b-board-check.log", outputs: ["board-review.json"], summary: boardReview ? `${(boardReview.fixes || []).length} fixes` : "" });

  // ---------- Pictures ----------
  // photos step (1 Dec 2026): the user's uploads per character (characters/upload/<name>-N.<ext>), used before any photo search
  const uploaded = files("characters/upload", /^.+-\d+\.(jpe?g|png|webp|heic)$/i), photosDone = J("photos-done.json"), photoAsk = J("characters/photo-request.json");
  add("photos", 1, "Character photos (your uploads)", "you (FE-Reelix upload)", wan, [
    photosDone && kv("Answer", [["Characters", photosDone.characters], ["With your photos", photosDone.uploaded], ["Answer", photosDone.answer]]),
    media("images", "Your photos (photo 1 of each character is the main reference)", uploaded.map((f) => img(`characters/upload/${f}`, base(f))), { fit: "contain" }),
  ], { outputs: ["photos-done.json"], skipWhy: "Only the AI motion look uses character photos.", unfinished: photoAsk && !photosDone ? "Waiting for your photos." : "",
    summary: photosDone ? `${photosDone.uploaded || 0} of ${photosDone.characters || 0} with your photos` : "" });

  const heroes = files("characters", /-hero\.(png|jpe?g|webp)$/i);
  const objRefs = files("characters", /^obj-.+\.png$/i);   // model-library objects rendered as references (shot "objects")
  add("heroes", 1, "Draw each character's hero picture (+ object references)", "FLUX.2 klein + 3D engine", wan, [
    media("images", "Hero pictures (the reference for every shot)", heroes.map((f) => img(`characters/${f}`, base(f).replace(/-hero$/, ""))), { fit: "contain" }),
    ...(objRefs.length ? [media("images", "Object references (model-library renders klein copies the shape from)", objRefs.map((f) => img(`characters/${f}`, base(f).replace(/^obj-/, ""))), { fit: "contain" })] : []),
  ], { log: "3-heroes.log", outputs: [...heroes, ...objRefs].map((f) => `characters/${f}`), skipWhy: "Only the AI motion look draws hero pictures.", summary: `${heroes.length} heroes${objRefs.length ? `, ${objRefs.length} objects` : ""}` });

  const photos = files("characters", /-photo-\d\.jpe?g$/i), heroReview = J("hero-review.json");   // P1/P2: real photos + part-by-part check
  add("hero-check", 1, "Check animal heroes (body parts vs real photo)", "visual-artist agent", wan && (photos.length > 0 || !!heroReview), [
    media("images", "Real reference photos (iNaturalist / Wikimedia Commons, open licence)", photos.map((f) => img(`characters/${f}`, base(f))), { fit: "contain" }),
    tryBlock("hero", "Hero tries (green border = the one every shot is drawn from)"),
    heroReview && table("Hero check", ["Character", "Missing parts", "Wrong colours", "Mistakes"], Object.entries(heroReview.checks || {}).map(([n, c]) => [n,
      Object.entries(c.parts || {}).filter(([, v]) => /^no/i.test(String(v))).map(([k]) => k).join("; "),
      Object.entries(c.colours || {}).filter(([, v]) => /^no/i.test(String(v))).map(([k]) => k).join("; "),
      Object.entries(c.forbidden || {}).filter(([, v]) => /^yes/i.test(String(v))).map(([k]) => k).join("; ")]), { wide: "Missing parts" }),
  ], { log: "3b-hero-check.log", outputs: ["hero-review.json"], skipWhy: "Only animal characters in the AI motion look are checked against real photos.", summary: heroReview ? `${(heroReview.redo || []).length} redraw(s)` : "" });

  const anchorPics = anchorNames.map((n) => pictures.find((f) => base(f) === n)).filter(Boolean);
  add("anchors", 1, "Draw anchor frames first", "FLUX", pics, [
    tryBlock("shot", "Anchor frames (the shot that fixes each character's look), every try: green border = the one used", anchorNames),
  ], { log: "4a-anchors.log", skipWhy: "This look draws no pictures, so there are no anchor frames.", summary: `${anchorPics.length} anchors` });

  const anchorReview = J("anchor-review.json");
  add("anchor-check", 1, "Check anchor frames", "image-checker agent", pics, [
    tryBlock("shot", "Anchor frames, every try (green border = the one used)", anchorNames),
    anchorReview && kv("Checker notes", [["Notes", anchorReview.notes], ["Redrawn", `${anchorReview.redo?.length || 0} anchor(s)`]]),
    anchorReview && table("Redraws asked for", ["Shot", "Reason", "Seed"], (anchorReview.redo || []).map((r) => [`s${r.scene}_${r.shot}`, r.reason || "", r.seed ?? ""]), { wide: "Reason" }),
  ], { outputs: ["anchor-review.json"], skipWhy: "This look draws no pictures.", summary: anchorReview ? `${anchorReview.redo?.length || 0} redrawn` : "" });

  const refs = files("characters", IMAGE).filter((f) => !/-hero(-try\d+)?\./.test(f));
  const cuts = dirs(path.join(dir, "characters", "_cuts")).flatMap((d) => files(`characters/_cuts/${d}`, IMAGE).map((f) => img(`characters/_cuts/${d}/${f}`, `${d} · ${base(f)}`)));
  add("cast", 1, "Cut out characters (references)", "Apple Vision + image-checker", pics, [
    table("Cast", ["Name", "Anchor shot", "Look", "Keep the same"], Object.entries(cast).map(([n, c]) => [n, c?.anchor || "", c?.look || "", c?.keep || ""]), { wide: "Look" }),
    media("images", "Character references", refs.map((f) => img(`characters/${f}`, base(f))), { fit: "contain" }),
    media("images", "Cut-outs found in the anchor frames", cuts, { collapsed: true, fit: "contain" }),
  ], { log: "4c-cast.log", outputs: ["characters/cast.json"], skipWhy: "This look builds characters in 3D code, so there is nothing to cut out.", summary: `${Object.keys(cast).length} characters` });

  add("images", 1, wan ? "Draw the other pictures (klein, heroes as reference)" : "Draw the other pictures (FLUX)", brief.imageModel === "klein" ? "FLUX.2 klein" : "FLUX schnell", pics, [
    tryBlock("shot", "Redrawn pictures, every try (green border = the one in the video)"),
    media("images", "Every shot picture used in the video, in story order", pictures.filter((f) => !/-try\d+\./.test(f)).map((f) => img(`assets/images/${f}`, `${base(f)} · ${see(shotOf[base(f)]).slice(0, 160)}`))),
  ], { log: "3-images.log", skipWhy: "This look draws no pictures; every shot is built in 3D (see Build 3D).", summary: `${pictures.filter((f) => !/-try\d+\./.test(f)).length} pictures` });

  const imageReview = J("image-review.json");
  const faces = J("assets/face-check.json");
  add("check", 1, "Check vs characters, redraw", "image-checker agent", pics, [
    tryBlock("shot", "Redrawn pictures, every try (green border = the one in the video)"),
    imageReview && kv("Checker notes", [["Notes", imageReview.notes], ["Redrawn", `${imageReview.redo?.length || 0} picture(s)`]]),
    imageReview && table("Redraws asked for", ["Shot", "Reason", "Seed"], (imageReview.redo || []).map((r) => [`s${r.scene}_${r.shot}`, r.reason || "", r.seed ?? ""]), { wide: "Reason" }),
    faces && table("Face check (smaller = more alike, under 0.75 is the same person)", ["Shot", "Character", "Distance"],
      Object.entries(faces.frames || {}).flatMap(([shot, who]) => Object.entries(who || {}).map(([name, d]) => [shot, name, plain(d)]))),
  ], { log: "4-image-check.log", outputs: ["image-review.json", "assets/face-check.json"], skipWhy: "This look draws no pictures.", summary: imageReview ? `${imageReview.redo?.length || 0} redrawn` : "" });

  const layers = files("assets/images", /_fg\.(png|webp)$/i);
  add("layers", 1, "Cut out 2.5D layers (Apple Vision)", "Apple Vision", pics, [
    media("images", "Foreground layers (move in front of the background for depth)", layers.map((f) => img(`assets/images/${f}`, base(f))), { fit: "contain" }),
    !layers.length && has("logs/4b-layers.log") ? { type: "note", text: "The step ran, but no shot needed a separate foreground layer." } : null,
  ], { log: "4b-layers.log", skipWhy: "This look is real 3D, so it needs no cut-out layers.", summary: `${layers.length} layers` });

  // ---------- Sound ----------
  const lineAudio = files("assets/voice", /^line\d+\.wav$/i);
  // the voice this video uses (brief.json voiceEngine, REELIX config/voices.json); older videos: Kokoro
  const VOICE_NAMES = { classic: ["Kokoro", "Kokoro (Classic)"], chatterbox: ["Chatterbox", "Chatterbox (Expressive A)"], qwen: ["Qwen3-TTS", "Qwen3-TTS (Expressive B)"] };
  const [voiceTitle, voiceTool] = VOICE_NAMES[brief.voiceEngine] || VOICE_NAMES.classic;
  const hiDub = J("dub/hi/dub.json");
  const hiLineAudio = files("dub/hi/voice", /\.wav$/i).sort();
  add("voice", 2, `Voiceover (${voiceTitle})`, voiceTool, true, [
    has("assets/voice.wav") ? media("audio", "Full voiceover", [{ name: "voice.wav", url: u("assets/voice.wav"), caption: lines?.durationSec ? `${lines.durationSec.toFixed(1)} s` : "" }]) : null,
    media("audio", "Line by line", lineAudio.map((f, i) => ({ name: f, url: u(`assets/voice/${f}`), caption: lines?.lines?.[i]?.text || script?.lines?.[i]?.text || "" }))),
    // the Hindi voice, to hear next to the English one (user, 16 Dec 2026). It is made at the end of the run by the "Hindi audio version" step.
    has("dub/hi/voice.wav") ? media("audio", "Hindi voiceover (full)", [{ name: "voice.wav", url: u("dub/hi/voice.wav"), caption: hiDub?.durationSec ? `${hiDub.durationSec.toFixed(1)} s, made by the Hindi audio step` : "made by the Hindi audio step" }]) : null,
    hiLineAudio.length ? media("audio", "Hindi, line by line", hiLineAudio.map((f, i) => ({ name: f, url: u(`dub/hi/voice/${f}`), caption: hiLineAudio.length === (hiDub?.lines || []).length ? hiDub.lines[i]?.text || "" : "" }))) : null,
    lines && table("Timing", ["#", "Speaker", "Voice", "Starts", "Ends", "Text"], (lines.lines || []).map((l, i) => [i + 1, l.speaker || "", l.voice || "", sec(l.start), sec(l.end), l.text || ""]), { wide: "Text" }),
  ], { log: "5-voice.log", outputs: ["assets/voice.wav", "assets/lines.json"], summary: lines?.durationSec ? `${lineAudio.length} lines, ${lines.durationSec.toFixed(1)} s` : "" });

  const captions = J("assets/captions.json");
  add("captions", 2, "Word-by-word captions (whisper)", "whisper", true, [
    Array.isArray(captions) && kv("Captions", [["Words", captions.length], ["First word at", sec(captions[0]?.start)], ["Last word ends", sec(captions[captions.length - 1]?.end)]]),
    Array.isArray(captions) && table("Every word", ["#", "Word", "Starts", "Ends"], captions.map((c, i) => [i + 1, c.text || "", sec(c.start), sec(c.end)]), { collapsed: true }),
  ], { log: "6-captions.log", outputs: ["assets/captions.json"], summary: Array.isArray(captions) ? `${captions.length} words` : "" });

  add("music", 2, "Background music (ACE-Step)", "ACE-Step", brief.music !== false, [
    has("assets/music.wav") ? media("audio", "Music", [{ name: "music.wav", url: u("assets/music.wav"), caption: board?.musicPrompt || "" }]) : null,
    kv("Mix", [["Music prompt", board?.musicPrompt], ["Volume in the mix", timeline?.musicVolume]]),
  ], { log: "7-music.log", outputs: ["assets/music.wav"], skipWhy: "Background music was switched off for this video." });

  const sfx = J("assets/sfx.json");
  add("sfx", 2, "Sound effects on the hits", "sound-designer agent", true, [
    Array.isArray(sfx) && table("Where each sound lands", ["Sound", "At", "Volume", "Why"], sfx.map((s) => [s.id || "", sec(s.start), s.volume ?? "", s.why || ""]), { wide: "Why" }),
    media("audio", "Sounds used", files("assets/sfx", /\.(wav|mp3)$/i).map((f) => ({ name: f, url: u(`assets/sfx/${f}`), caption: "" }))),
  ], { log: "7b-sfx.log", outputs: ["assets/sfx.json"], summary: Array.isArray(sfx) ? `${sfx.length} hits` : "" });

  // ---------- Build and render ----------
  const jobs = J("assets/clips/jobs.json");
  const grade = J("assets/clips/grade-report.json") || {};
  const clips = files("assets/clips", VIDEO);
  const rawClips = files("assets/clips/raw", VIDEO);
  const usedClips = new Set((timeline?.scenes || []).map((s) => (s.clip ? path.basename(s.clip) : null)).filter(Boolean));
  const clipItem = (rel, f) => ({ name: f, url: u(rel), caption: `${base(f)} · ${shotOf[base(f)]?.motionPrompt || ""}`.slice(0, 180), poster: pictures.find((p) => base(p) === base(f)) ? u(`assets/images/${pictures.find((p) => base(p) === base(f))}`) : null });
  add("motion", 3, "Animate shots (Wan AI motion)", "Wan 2.2 + Real-ESRGAN", wan, [
    usedClips.size ? { type: "note", text: `${usedClips.size} of ${clips.length} clips are used in the final video; the others were replaced by still pictures after the review.` } : null,
    media("videos", "Finished clips (sharpened, speed plan and grade applied)", clips.map((f) => ({ ...clipItem(`assets/clips/${f}`, f), badge: usedClips.size ? (usedClips.has(f) ? "in final video" : "dropped") : "" }))),
    media("videos", "Raw Wan clips (before sharpening)", rawClips.map((f) => clipItem(`assets/clips/raw/${f}`, f)), { collapsed: true }),
    table("Wan jobs", ["Shot", "Frames", "Seed", "Prompt"], (jobs?.jobs || []).map((j) => [base(path.basename(j.out || "")), j.frames ?? "", j.seed ?? "", j.prompt || ""]), { wide: "Prompt", collapsed: true }),
    table("Speed plan and colour grade", ["Shot", "Speed", "Brightness", "Contrast", "Saturation", "Light kept"],
      Object.entries(grade).map(([name, g]) => [name, speedText(g.speed), g.brightness ?? "", g.contrast ?? "", g.saturation ?? "", g.keepLight ? "yes" : "no"])),
  ], { log: "8a-motion.log", outputs: ["assets/clips/jobs.json", "assets/clips/grade-report.json"], skipWhy: "Only the AI motion look animates shots with Wan.", summary: `${clips.length} clips` });

  const code = files("project/custom", /\.(tsx|ts)$/i);
  const stills = files("logs", /^still-.*\.png$/i);
  // the 3D build is finished only when every shot that needs a scene file has one (Lego: every shot; other looks: "custom" shots)
  const need3d = pics ? shots.filter((s) => s.engine === "custom").length : shots.filter((s) => s.engine !== "kinetic").length;
  const built3d = code.filter((f) => /^S\d+_\d+\.tsx$/i.test(f)).length;
  const building = need3d > 0 && built3d < need3d && !has("final.mp4") ? `${built3d} of ${need3d} shots built so far` : "";
  add("build3d", 3, pics ? "Build 3D / motion scenes" : "Build 3D world + every shot", pics ? "animator agent" : "set-builder agent", true, [
    media("images", "Test frames of each 3D shot", stills.map((f) => img(`logs/${f}`, base(f).replace(/^still-/, "")))),
    media("code", "Scene code (project/custom)", code.map((f) => ({ name: f, text: T(`project/custom/${f}`) || "" })), { collapsed: true }),
    !stills.length && !code.length && has("logs/8b-build3d.log") ? { type: "note", text: "The step ran, but this video needed no custom 3D or motion scene." } : null,
  ], { log: "8b-build3d.log", summary: code.length ? `${code.length} scene files` : "", unfinished: building });

  add("timeline", 3, "Build timeline", "pipeline", true, [
    timeline && kv("Timeline", [["Length", sec(timeline.durationSec)], ["Size", `${timeline.width} x ${timeline.height}, ${timeline.fps} fps`], ["Font", timeline.font], ["Accent", timeline.accent], ["Music volume", timeline.musicVolume]]),
    timeline && table("Shots on the timeline", ["#", "Starts", "Length", "Engine", "Source", "Motion", "Label"],
      (timeline.scenes || []).map((s, i) => [i + 1, sec(Number(s.start)), sec(Number(s.duration)), s.engine || "image", s.clip || s.component || s.image || "", s.motion || "", s.label || ""])),
  ], { outputs: ["project/timeline.json"], summary: timeline ? `${timeline.scenes?.length || 0} shots, ${Number(timeline.durationSec || 0).toFixed(1)} s` : "",
    unfinished: building ? "A first timeline exists; it is built again when the 3D shots are finished" : "" });

  const finals = files("", /^final.*\.mp4$/i);
  add("render", 3, "Render video (Remotion)", "Remotion", true, [
    media("videos", "Rendered video", finals.map((f) => ({ name: f, url: u(f), caption: `${((stat(path.join(dir, f))?.size || 0) / 1048576).toFixed(1)} MB`, poster: has("thumbnail.png") ? u("thumbnail.png") : null })), { large: true }),
    media("images", "Frames pulled from the render", files("logs/frames", IMAGE).map((f) => img(`logs/frames/${f}`, base(f))), { collapsed: true }),
  ], { log: "9-render.log", outputs: ["final.mp4"] });

  const review = J("review.json");
  add("review", 3, "Fresh-eyes review (P0/P1/P2)", "reviewer agent", true, [
    review && kv("First review", [["Score", review.score != null ? `${review.score} / 10` : ""], ["Verdict", review.verdict]]),
    review && table("Problems found", ["Rank", "At", "Problem", "Fix"], (review.fixes || []).map((f) => [f.rank || "", f.at || "", f.problem || "", f.fix || ""]), { wide: "Problem" }),
    media("images", "Frames the reviewer looked at", files("logs/review-frames", IMAGE).map((f) => img(`logs/review-frames/${f}`, base(f))), { collapsed: true }),
  ], { log: "10-review.log", outputs: ["review.json"], summary: review?.score != null ? `${review.score} / 10` : "" });

  const reviewMd = T("review.md");
  const after = /score:\s*\**\s*([\d.]+)/i.exec(reviewMd || "");
  add("fix", 3, "Fix P0/P1 and re-render", "animator agent", true, [markdown("Review after the fixes", reviewMd)],
    { log: "10b-fix.log", outputs: ["review.md"], summary: after ? `${after[1]} / 10 after fixes` : "" });

  // ---------- Publish ----------
  const thumb = J("thumbnail.json");
  add("thumb", 4, "Thumbnail + YouTube text", pics ? "thumbnail-designer agent + FLUX" : "thumbnail-designer agent + a video frame", true, [
    media("images", "Thumbnail", [has("thumbnail.png") && img("thumbnail.png", "final thumbnail"), has("assets/thumb_raw.png") && img("assets/thumb_raw.png", "picture before the headline")].filter(Boolean)),
    thumb && kv("Thumbnail", [["Headline", thumb.headline], ["Picture prompt", thumb.imagePrompt], ["Seed", thumb.seed]]),
    markdown("YouTube text", T("youtube.md"), { copy: true }),
  ], { log: "11-thumbnail.log", outputs: ["thumbnail.png", "thumbnail.json", "youtube.md"], summary: thumb?.headline || "" });

  const kitOpts = J("thumbnails/options.json");
  add("kit", 4, "Thumbnail choices, hashtags, chapters", "tools/upload_kit.py", true, [
    kitOpts && media("images", "Thumbnail choices", (kitOpts.options || []).filter((o) => has(`thumbnails/${o.file}`)).map((o) => img(`thumbnails/${o.file}`, `choice ${o.n}, from ${o.at} s`))),
  ], { log: "11a-upload-kit.log", outputs: ["thumbnails/options.json"], summary: kitOpts ? `${(kitOpts.options || []).length} choices` : "" });
  add("subtitles", 4, "Subtitles (English + Hindi)", "tools/subtitles.py + translator agent", true, [
    markdown("Subtitles (English)", has("subtitles.en.srt") ? "```\n" + srtText(T("subtitles.en.srt")) + "\n```" : null, { copy: true }),
    markdown("Subtitles (Hindi)", has("subtitles.hi.srt") ? "```\n" + srtText(T("subtitles.hi.srt")) + "\n```" : null, { copy: true }),
    markdown("YouTube text (Hindi)", T("youtube.hi.md"), { copy: true }),
  ], { log: "11b-subtitles.log", outputs: ["subtitles.en.srt", "subtitles.hi.srt", "youtube.hi.md"], summary: has("subtitles.hi.srt") ? "English + Hindi" : has("subtitles.en.srt") ? "English" : "" });
  const dubDone = J("dub/hi/dub.json");
  add("dub", 4, "Hindi audio version", "cli/dub.mjs (Hindi script + Chatterbox)", brief?.hindiAudio === true || has("final.hi.mp4"), [
    dubDone && kv("Hindi version", [["Spoken from", dubDone.way === "hindi-script" ? "the Hindi script" : "a line-by-line translation"], ["Voice", dubDone.voice], ["Lines", (dubDone.lines || []).length], ["A little faster to fit", dubDone.fasterLines], ["Still too long", dubDone.overLines]]),
  ], { log: "13-dub-hi.log", outputs: ["final.hi.mp4"], skipWhy: "This video was made before the Hindi version was part of the pipeline, or with it switched off", summary: has("final.hi.mp4") ? "final.hi.mp4" : "" });
  const clipsDone = J("clips-done.json");
  add("clips", 4, "Cut clips from the video", "cli/clips.mjs (clipper agent + FFmpeg)", brief?.format === "video" && Number(brief?.clips) > 0, [
    clipsDone && kv("Clips", [["Asked for", clipsDone.asked], ["Cut", clipsDone.cut]]),
  ], { log: "14-clips.log", outputs: ["clips-done.json"], skipWhy: brief?.format === "video" ? "Clips were switched off when this video was created" : "Clips are cut from videos only, not from Shorts", summary: clipsDone ? `${clipsDone.cut} clips` : "" });
  add("memory", 4, "Agents save lessons to memory", "producer agent", true, [
    markdown("Lessons from this video", T("lessons.md")),
    markdown("Run stats", T("RUN-STATS.md"), { collapsed: true }),
  ], { log: "12-memory.log", outputs: ["lessons.md", "RUN-STATS.md"] });

  // ---------- Chronicle videos (look "doodle"; REELIX 20 Dec 2026, optimizations/2026-12-20-chronicle-pipeline) ----------
  // Their own steps and order, as REELIX cli/pipeline.mjs runs them: the voice comes first (every shot is timed on the spoken lines),
  // then the doodle-director's plan, the backgrounds and their history check. No storyboard, pictures per shot, sound effects or 3D.
  if (brief.look === "doodle") {
    const shotsJ = J("shots.json"), castJ = J("cast.json"), dd = J("director-done.json"), pace = J("assets/pace.json"), bgc = J("bg-check-done.json"), td = J("thumb-design.json");
    add("pace", 2, "Voice pace (165 words a minute)", "tools/doodle_pace.py", true, [
      pace && kv("Pace", [["Words a minute", pace.wpm], ["Target", pace.target], ["Slowed to (atempo)", pace.atempo], ["Length", sec(pace.seconds)]]),
      has("assets/voice-raw.wav") ? media("audio", "Voice before the pace", [{ name: "voice-raw.wav", url: u("assets/voice-raw.wav"), caption: "as the voice step made it" }]) : null,
    ], { log: "5b-pace.log", outputs: ["assets/pace.json"], summary: pace ? `${pace.wpm} words a minute` : "" });
    add("director", 1, "Plan the cast and every shot (doodle director)", "doodle-director agent + tools/doodle_check.py", true, [
      dd && kv("Checker", [["Result", dd.check]]),
      shotsJ?.map && kv("Map", [["Home country", shotsJ.map.home], ["Today's neighbours", (shotsJ.map.today || []).join(", ")], ["Rivers", (shotsJ.map.rivers || []).join(", ")]]),
      castJ && table("Cast (one look for the whole video)", ["Id", "Name", "Design", "Outfit", "Hat"], (castJ.people || []).map((p) => [p.id, p.name || "", p.design || "", p.outfit || "", p.hat || ""])),
      shotsJ && table("Every shot", ["#", "From", "To", "Type", "Shows"], (shotsJ.shots || []).map((x, i) => [i + 1, sec(x.from), sec(x.to), x.type || "", x.bg || x.title || x.label || x.text || x.view || ""]), { collapsed: true }),
    ], { log: "3-director.log", outputs: ["cast.json", "shots.json", "director-done.json"], summary: shotsJ ? `${(castJ?.people || []).length} people, ${(shotsJ.shots || []).length} shots` : "" });
    const bgs = files("assets/bg", IMAGE).filter((f) => !f.startsWith("thumb-"));
    add("backgrounds", 1, "Paint the backgrounds (FLUX)", "FLUX schnell", true, [
      media("images", "Backgrounds", bgs.map((f) => img(`assets/bg/${f}`, (shotsJ?.backgrounds || []).find((b) => `${b.id}.png` === f)?.prompt || base(f)))),
    ], { log: "3b-backgrounds.log", outputs: ["bg-paint-done.json"], summary: bgs.length ? `${bgs.length} of ${(shotsJ?.backgrounds || []).length}` : "" });
    add("bg-check", 1, "Check backgrounds for history mistakes", "reviewer agent + FLUX", true, [
      bgc && table("Rounds", ["Round", "Checked", "Fixed"], (bgc.rounds || []).map((r) => [r.round, r.checked, (r.bad || []).join("; ")]), { wide: "Fixed" }),
      bgc && kv("Result", [["Still not right", (bgc.left || []).join(", ") || "none"]]),
      media("images", "Pictures replaced", files("check/bg/rejected", IMAGE).map((f) => img(`check/bg/rejected/${f}`, base(f))), { collapsed: true }),
    ], { log: "3c-bg-check.log", outputs: ["bg-check-done.json"], summary: bgc ? `${(bgc.rounds || []).length} round(s), ${(bgc.left || []).length} left` : "" });
    const NOT = { board: "the doodle-director plans every shot (shots.json)", "board-check": "the shot plan is checked by tools/doodle_check.py",
      anchors: "the backgrounds are painted empty; the people are drawn in code", "anchor-check": "see Check backgrounds", cast: "the cast is drawn in code (cast.json)",
      images: "see Paint the backgrounds", check: "see Check backgrounds", layers: "no cut-outs", sfx: "no sound effects", build3d: "no 3D", timeline: "the doodle engine renders from shots.json" };
    const ORDER = ["brief", "script", "hindi", "voice", "pace", "captions", "director", "backgrounds", "bg-check", "music", "render", "review", "fix", "thumb", "kit", "subtitles", "dub", "clips", "memory"];
    for (const st of steps) {
      if (NOT[st.key]) Object.assign(st, { status: "skipped", note: `Chronicle videos have no such step: ${NOT[st.key]}.`, summary: "", blocks: [], outputs: [] });
      if (st.key === "music") st.phase = 3;
      if (st.key === "review") Object.assign(st, { title: "Frame check (one frame per shot)", blocks: [...st.blocks.filter((b) => b.type !== "images"), media("images", "Frames checked (sheets of 12)", files("check/frames", /^sheet-\d+\.jpg$/i).map((f) => img(`check/frames/${f}`, base(f))), { collapsed: true })].filter(Boolean) });
      if (st.key === "fix") st.tool = "doodle-director agent";
      if (st.key === "thumb") { st.tool = "thumbnail-designer agent + a random design (tools/doodle_thumb.sh)"; const k = td && kv("Design (random)", [["Layout", td.layout], ["Font", td.font], ["Title", td.title], ["People", (td.people || []).map((x) => x.who).join(", ")]]); if (k) st.blocks.splice(1, 0, k); }
    }
    const rest = steps.filter((x) => !ORDER.includes(x.key));
    steps.splice(0, steps.length, ...ORDER.map((k) => steps.find((x) => x.key === k)).filter(Boolean), ...rest);
    steps.forEach((x, i) => { x.n = i + 1; });
  }
  // ---------- Puppet 2D videos (look "puppet2d"; REELIX 22 Dec 2026, optimizations/2026-12-22-puppet-2d) ----------
  // The script from the books, the user's approval, the voice with feelings and character voices, then the scenes and the drawing.
  if (brief.look === "puppet2d") {
    const okd = J("script-approved.json"), dd = J("director-done.json"), check = J("puppet/check/check.json"), td = J("thumb-design.json"), people = J("puppet/people.json")?.people, okc = J("characters-approved.json"), cj = J("characters/cards.json"), cards = (cj?.people || []).filter((p) => !p.known), cardsOld = [...(cj?.people || []).filter((p) => p.known), ...(cj?.approved || [])];
    add("approve", 0, "You approve the script", "you (Approve / Ask for changes)", true, [
      okd && kv("Approved", [["When", okd.at ? new Date(okd.at).toLocaleString() : ""], ["Version", okd.round], ["From", okd.from]]),
      files("check", /^script-round-\d+\.json$/).length > 0 && kv("Earlier versions kept", files("check", /^script-round-\d+\.json$/).map((f) => [f, "check/" + f])),
    ], { log: "1c-approve.log", outputs: ["script-approved.json"], summary: okd ? "approved" : "" });
    add("characters", 0, "You approve the new characters", "puppet-director agent, then you (Approve)", true, [
      cards.length > 0 && media("images", "New characters", cards.map((p) => img(p.card, p.name)), { fit: "contain" }),
      cardsOld.length > 0 && media("images", "Already approved", cardsOld.map((p) => img(p.card, p.name)), { fit: "contain" }),
      okc && kv("Approved", [["When", okc.at ? new Date(okc.at).toLocaleString() : ""], ["New", (okc.names || okc.people || []).join(", ") || "nobody, all were drawn before"]]),
    ], { log: "1d-characters.log", outputs: ["characters-approved.json"], summary: okc ? (okc.people?.length ? `${okc.people.length} new` : "nobody new") : "" });
    add("director", 3, "Act out every scene (puppet director)", "puppet-director agent + tools/puppet.py", true, [
      dd && kv("Checker", [["Result", dd.check], ["People", (check?.people || []).join(", ")], ["New people", people ? Object.keys(people).join(", ") : ""]]),
      media("images", "Every shot, tested before drawing", files("puppet/check", /^sheet-\d+\.jpg$/i).map((f) => img(`puppet/check/${f}`, base(f)))),
    ], { log: "3-director.log", outputs: ["puppet/shots.py", "director-done.json"], summary: dd ? String(dd.check || "").slice(0, 80) : "" });
    const NOT = { hindi: "the video itself is in Hindi", dub: "the video itself is in Hindi", board: "the puppet-director writes every scene (puppet/shots.py)", "board-check": "the scenes are checked by tools/puppet.py", photos: "the people are drawn in code",
      heroes: "the people are drawn in code", "hero-check": "the people are drawn in code", anchors: "the people are drawn in code", "anchor-check": "the people are drawn in code", cast: "the people are drawn in code", images: "the places are drawn in code",
      check: "see Frame check", layers: "no cut-outs", sfx: "no sound effects", motion: "the puppets move in code", build3d: "no 3D", timeline: "tools/puppet.py times every shot on the voice" };
    const TITLE = { voice: "Voiceover (feelings, pace, characters)", captions: "Word times", render: "Draw the video (puppets)", review: "Frame check (two frames per shot)", fix: "Fix P0/P1 and draw again", thumb: "Thumbnail (random design) + YouTube text", subtitles: "Subtitles (Hindi + English)" };
    const TOOL = { voice: "tools/puppet_voice.py (Chatterbox, checked by whisper)", captions: "tools/captions.py", render: "tools/puppet.py", fix: "puppet-director agent", thumb: "thumbnail-designer agent + tools/puppet.py" };
    const PHASE = { voice: 2, captions: 2, music: 3 };
    const ORDER = ["brief", "script", "approve", "characters", "voice", "captions", "director", "music", "render", "review", "fix", "thumb", "kit", "subtitles", "clips", "memory"];
    for (const st of steps) {
      if (NOT[st.key]) Object.assign(st, { status: "skipped", note: `Puppet 2D videos have no such step: ${NOT[st.key]}.`, summary: "", blocks: [], outputs: [] });
      if (TITLE[st.key]) st.title = TITLE[st.key];
      if (TOOL[st.key]) st.tool = TOOL[st.key];
      if (PHASE[st.key]) st.phase = PHASE[st.key];
      if (st.key === "voice" && lines?.lines) { const t = table("Feeling and pace of every line", ["#", "Speaker", "Voice", "Feeling", "Pace"], lines.lines.map((l, i) => [i + 1, l.speaker || "", l.voice || "", l.emotion || "", l.speed || ""])); if (t) st.blocks.splice(1, 0, t); }
      if (st.key === "review") st.blocks = [...st.blocks.filter((b) => b.type !== "images"), media("images", "Frames checked", files("check/frames", /^sheet-\d+\.jpg$/i).map((f) => img(`check/frames/${f}`, base(f))), { collapsed: true })].filter(Boolean);
      if (st.key === "thumb" && td) { const k = kv("Design (random)", [["Layout", td.layout], ["Font", td.font], ["Title", td.title]]); if (k) st.blocks.splice(1, 0, k); }
    }
    const rest = steps.filter((x) => !ORDER.includes(x.key));
    steps.splice(0, steps.length, ...ORDER.map((k) => steps.find((x) => x.key === k)).filter(Boolean), ...rest);
    steps.forEach((x, i) => { x.n = i + 1; });
  }
  return steps;
}
