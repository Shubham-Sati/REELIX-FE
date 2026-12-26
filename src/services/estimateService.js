// A rough "how long will it take to make" for the Create dialog. Pure maths, no React.
// Fitted 8 Dec 2026 on 28 real runs (FE-Reelix run logs, work minutes only: usage-limit waits left out; failed tries count):
// Lego 30 s to 3 min Shorts and 2.5 / 5 / 10 min videos (57-235 min), AI motion 30 s to 2.5 min Shorts and two 10 min videos
// (229-1144 min). Painted is from the 13 Nov 30 s runs (32-43 min); cartoon has no run yet.
// Proof and re-fit scripts: REELIX/docs/experiments/2026-12-08-create-estimates (most runs within 15%, all within 30%).

/** Shots REELIX plans, as measured: a Short ~2.6 s a shot; a video ~3.75 s up to 3 min, ~5.3 s above (shots held longer). */
const shotsFor = (format, sec) => (format === "short" ? sec / 2.6 : sec <= 180 ? sec / 3.75 : sec / 5.3);

/** AI motion shots that Wan animates, as measured: a 30 s Short all of them, a longer Short about half, a video about a quarter. */
const movingFor = (format, sec, shots) => (format === "short" ? (sec <= 45 ? shots : shots * 0.5) : shots * 0.27);

// minutes = fixed start-up work + minutes per shot + (AI motion only) minutes per moving shot
// measured = the longest length (seconds) a real run has proved, per format
const MODEL = {
  toy3d: { fixed: 36, perShot: 2.2, measured: { short: 180, video: 600 } },
  painted: { fixed: 19, perShot: 1.7, measured: { short: 30, video: 0 } },
  cartoon: { fixed: 19, perShot: 2.3, measured: { short: 0, video: 0 } }, // no cartoon video made yet
  aimotion: { fixed: 8, perShot: 4.8, perMoving: 15.4, measured: { short: 150, video: 600 } },
  // chronicle (20 Dec 2026): from the India video made step by step by hand (~3.5 h for 10 min, most of it FLUX backgrounds and
  // their history check); no pipeline run yet, so never "measured"
  doodle: { fixed: 30, perShot: 1.6, measured: { short: 0, video: 0 } },
  // Puppet 2D (22 Dec 2026): voice, music and drawing measured on the Kevat Short, agents guessed; your reading time not counted
  puppet2d: { fixed: 25, perShot: 1.1, measured: { short: 0, video: 0 } },
};

/** Minutes to make it, or null when the look is unknown. voiceSecPerLine: the chosen voice's seconds per spoken line (REELIX
 *  config/voices.json secPerLine: classic 3, the expressive ones 8-10); the fit takes classic as the base, so only the extra is added. */
export function estimateMinutes(look, format, sec, voiceSecPerLine = 3) {
  const m = MODEL[look];
  if (!m || !sec) return null;
  const shots = shotsFor(format, sec);
  const moving = m.perMoving ? movingFor(format, sec, shots) : 0;
  if (look === "puppet2d") voiceSecPerLine = 3;   // its own voice step, whatever engine tab is open
  const lines = sec / 4.6;   // about 2.6 words a second and 12 words a line
  return m.fixed + shots * m.perShot + moving * (m.perMoving || 0) + (lines * Math.max(0, voiceSecPerLine - 3)) / 60;
}

/** "about 35 minutes" / "about 1.5 hours (estimate ...)". A time is only "measured" up to the longest real run in that look and format. */
export function estimateText(look, format, sec, voiceSecPerLine) {
  const minutes = estimateMinutes(look, format, sec, voiceSecPerLine);
  if (minutes == null) return "";
  const hours = +(Math.round(minutes / 30) / 2).toFixed(1);
  const amount = minutes < 55 ? `about ${Math.round(minutes / 5) * 5} minutes` : `about ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const measured = sec <= (MODEL[look].measured[format === "short" ? "short" : "video"] || 0);
  return measured ? amount : `${amount} (estimate, none this long made yet)`;
}
