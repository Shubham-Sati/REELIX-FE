import { AudioLines, BookOpenText, Box, Brain, Captions, CheckCheck, ClipboardList, Film, Frame, Image, Images, Layers, ListOrdered, Mic, Music, PenLine, Scissors, ScanFace, Sparkles, UserRound, Wand2, Wrench } from "lucide-react";

// Icon for each pipeline step key sent by the API (server/steps.js).
export const STEP_ICONS = {
  brief: ClipboardList, script: PenLine, board: BookOpenText, heroes: UserRound, anchors: Frame, "anchor-check": ScanFace, cast: Scissors,
  images: Images, check: CheckCheck, layers: Layers, voice: Mic, captions: Captions, music: Music, sfx: AudioLines, motion: Wand2,
  build3d: Box, timeline: ListOrdered, render: Film, review: Sparkles, fix: Wrench, thumb: Image, memory: Brain,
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
];
