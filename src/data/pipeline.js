import { AudioLines, Languages, BookOpenText, Box, Brain, Captions, CheckCheck, ClipboardList, Camera, Film, Frame, Image, Images, Layers, ListOrdered, Mic, Music, PenLine, Scissors, ScanFace, Sparkles, Subtitles, UserRound, Wand2, Wrench } from "lucide-react";

// Icon for each pipeline step key sent by the API (server/steps.js).
export const STEP_ICONS = {
  brief: ClipboardList, script: PenLine, approve: CheckCheck, characters: UserRound, director: Wand2, hindi: Languages, board: BookOpenText, photos: Camera, heroes: UserRound, anchors: Frame, "anchor-check": ScanFace, cast: Scissors,
  images: Images, check: CheckCheck, layers: Layers, voice: Mic, captions: Captions, music: Music, sfx: AudioLines, motion: Wand2,
  build3d: Box, timeline: ListOrdered, render: Film, review: Sparkles, fix: Wrench, thumb: Image, kit: Images, subtitles: Subtitles, dub: Mic, clips: Scissors, memory: Brain,
};

// The short version of the pipeline, for the landing page animation.
export const PIPELINE_STORY = [
  { key: "script", label: "Script", text: "Facts are researched, the hook is scored" },
  { key: "board", label: "Storyboard", text: "Scenes, shots, camera and speed" },
  { key: "images", label: "Pictures", text: "Every shot is drawn and checked" },
  { key: "voice", label: "Voice", text: "Line by line, then captions" },
  { key: "music", label: "Music + SFX", text: "A score and hits on the beats" },
  { key: "motion", label: "Motion", text: "AI motion or a 3D world" },
  { key: "render", label: "Render", text: "One timeline, one video" },
  { key: "review", label: "Review", text: "Fresh eyes, then fixes" },
  { key: "thumb", label: "Thumbnail", text: "Picture, headline, YouTube text" },
  { key: "subtitles", label: "Subtitles", text: "English + Hindi subtitles, Hindi upload text" },
];

// What each pipeline step does, in one or two plain sentences (shown when a step is opened in the progress list).
export const STEP_ABOUT = {
  brief: "Your answers: what the video is about, Short or Video, the style and the look.",
  script: "Looks up the facts, then writes the hook, every spoken line and the ending, with a feeling and an acting note for each line. The hook is scored before it moves on.",
  characters: "Puppet 2D only: people of the story who were never drawn before are drawn now, and the run stops until you approve them. Approved characters are saved and look the same in every later video. Nobody new: this step is skipped in a second.",
  approve: "Puppet 2D only: the run stops here until you have read the script and approved it, or asked for changes. Nothing else is made before that, and a script changed later needs a new approval.",
  director: "Plans who is on screen, where, and what they do in every shot, timed on the spoken lines.",
  board: "Splits the script into scenes and shots: what we see, the camera move, the speed, who is in the shot.",
  photos: "Waits for you to upload up to 6 real photos of each character (only when the video was started from this app). Characters without photos get a photo search; after 5 minutes with no change from you it carries on with what you gave.",
  heroes: "Draws one clean picture of each character. Every later shot is drawn with it as the reference, so the person stays the same.",
  anchors: "Draws the one shot per character that fixes how that character looks.",
  "anchor-check": "A checker looks at the anchor shots (age, clothes, face) and asks for redraws where they are wrong.",
  cast: "Cuts each character out of its anchor shot to use as a reference.",
  images: "Draws the picture for every other shot.",
  check: "Compares every picture with the characters and the script, measures the faces, and redraws the bad ones.",
  layers: "Cuts the front part of a picture into its own layer, so it can move in front of the background.",
  voice: "Speaks every line with the voice picked when the video was created: Classic (Kokoro, one tone) or Expressive A / B (Chatterbox / Qwen3-TTS, a feeling per line), then joins them into one track.",
  captions: "Listens to the voice track and times every word for the on-screen captions.",
  music: "Makes the background music from the music prompt in the storyboard.",
  sfx: "Places sound effects (whoosh, hit, riser) on the moments that need them.",
  motion: "Turns each still picture into a moving clip with Wan, sharpens it, then applies the speed plan and the colour grade. The slowest step.",
  build3d: "Writes the 3D scene for every shot (people, props, camera) and renders a test frame of each.",
  timeline: "Lines up pictures, clips, voice, music, captions and sound effects on one timeline.",
  render: "Renders the timeline into final.mp4.",
  review: "A reviewer with fresh eyes watches frames of the video, gives a score out of 10 and lists problems by rank.",
  fix: "Fixes the P0 and P1 problems from the review, renders again and checks the result.",
  subtitles: "Writes subtitles.en.srt from the script words and their times, then the translator agent writes the Hindi subtitles (same cues and times) and the Hindi title, description and tags. Upload them in YouTube Studio.",
  thumb: "Makes the thumbnail (a new picture for 2D looks, a frame of the video for 3D looks) with its headline, and writes the YouTube title, description and tags.",
  kit: "Picks 3 more thumbnail choices from frames of the finished video (the first thumbnail stays in use until you pick another in the Upload tab), and adds hashtags and chapters to the upload text when they are missing.",
  hindi: "Writes the Hindi script from the meaning of the English one: everyday spoken Hindi in the suspense way (breaks a belief first, teases before answers), a feeling on every line, inside a word budget for each scene and each line. The Hindi audio is spoken from it.",
  dub: "Makes the Hindi version: the approved Hindi voice speaks the Hindi script, timed scene by scene, and it is mixed with the same music, sounds and picture into final.hi.mp4. A scene that runs long is said shorter, never rushed.",
  clips: "Only when clips were switched on for this video: picks the strongest moments and cuts them into vertical clips. They appear in the video's Clips tab and on the Clips page.",
  memory: "The agents write down 1 to 3 lessons from this video for the next one.",
};
