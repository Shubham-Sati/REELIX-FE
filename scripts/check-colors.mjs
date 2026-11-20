// Fails if a colour is written outside src/themes. Components must use the theme tokens (see CLAUDE.md).
//   node scripts/check-colors.mjs
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("src");
const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\(/g;
const bad = [];

(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (file !== path.join(root, "themes")) walk(file); continue; }
    if (!/\.(css|jsx?|svg)$/.test(entry.name)) continue;
    fs.readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      const hits = line.replace(/&#\d+;/g, "").match(COLOR);
      if (hits) bad.push(`${path.relative(".", file)}:${i + 1}  ${hits.join(" ")}`);
    });
  }
})(root);

if (bad.length) {
  console.error(`Hardcoded colours found (use a token from src/themes instead):\n${bad.join("\n")}`);
  process.exit(1);
}
console.log("check-colors: no hardcoded colours outside src/themes");
