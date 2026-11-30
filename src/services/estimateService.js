// A rough "how long will it take to make" for the Create dialog. Pure maths, no React.
// Built from real runs on this Mac (Nov 2026): 30 s Shorts in Lego (22-37 min), painting (32-43 min) and AI motion (about 3.5 h),
// and one 60 s Lego Short (57 min: 16 shots, the 3D build alone 41 min = about 2.3 min per shot once shots are checked one by one).
// Everything else is worked out from those: longer = more shots = more time. Update the numbers when longer ones have been made.

/** Shots REELIX plans: one every ~3.3 s, or every ~6 s once the video is over 3 minutes (the storyboard rule). */
const shotsFor = (sec) => (sec <= 180 ? sec / 3.3 : sec / 6);

// minutes = fixed start-up work + minutes per shot + (AI motion only) minutes per moving shot
const MODEL = {
  toy3d: { fixed: 12, perShot: 2.3, measured: 60 }, // measured = the longest length (seconds) a real run has proved
  painted: { fixed: 19, perShot: 1.7, measured: 30 },
  cartoon: { fixed: 19, perShot: 2.3, measured: 0 }, // no cartoon video made yet
  aimotion: { fixed: 25, perShot: 2.2, perMoving: 16, measured: 30 },
};

/** Minutes to make it, or null when the look is unknown. voiceSecPerLine: the chosen voice's seconds per spoken line (REELIX
 *  config/voices.json secPerLine: classic 3, the expressive ones 8-10); the runs above used classic, so only the extra is added. */
export function estimateMinutes(look, format, sec, voiceSecPerLine = 3) {
  const m = MODEL[look];
  if (!m || !sec) return null;
  const shots = shotsFor(sec);
  const moving = m.perMoving ? (format === "short" && sec <= 45 ? shots : shots / 4) : 0; // a 30 s Short animates every shot
  const lines = sec / 4.6;   // about 2.6 words a second and 12 words a line
  return m.fixed + shots * m.perShot + moving * (m.perMoving || 0) + sec / 30 + (lines * Math.max(0, voiceSecPerLine - 3)) / 60;
}

/** "about 35 minutes" / "about 1.5 hours (estimate ...)". A time is only "measured" up to the longest Short really made in that look. */
export function estimateText(look, format, sec, voiceSecPerLine) {
  const minutes = estimateMinutes(look, format, sec, voiceSecPerLine);
  if (minutes == null) return "";
  const hours = +(Math.round(minutes / 30) / 2).toFixed(1);
  const amount = minutes < 55 ? `about ${Math.round(minutes / 5) * 5} minutes` : `about ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const measured = format === "short" && sec <= MODEL[look].measured;
  return measured ? amount : `${amount} (estimate, none this long made yet)`;
}
