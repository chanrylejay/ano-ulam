// Regenerate after changing pantry artwork: node scripts/build-fridge-footprints.mjs
// Only the asset build needs ffmpeg. The browser receives two small outlines per sticker.
import { readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = new URL("../public/ingredient-stickers/", import.meta.url);
const resolution = 64;
const columns = 64;
const artScale = 0.96;
const rows = [];

for (const file of readdirSync(root).filter(name => name.endsWith(".webp")).sort()) {
  const image = spawnSync("ffmpeg", ["-v", "error", "-i", fileURLToPath(new URL(file, root)), "-vf",
    `scale=${resolution}:${resolution}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"]);
  if (image.status !== 0) throw Error(image.error?.message || image.stderr.toString());
  let hash = 2166136261;
  for (const char of file) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const tilt = (hash >>> 0) % 29 - 14;
  const radians = tilt * Math.PI / 180;
  const lower = [], upper = [];
  for (let column = 0; column < columns; column++) {
    let low = resolution, high = 0;
    for (let row = 0; row < resolution; row++) {
      // Sample the same centered rotation and scale used to paint the fridge artwork.
      const dx = ((column + .5) / columns - .5) * resolution;
      const dy = row + .5 - resolution / 2;
      const x = Math.floor((dx * Math.cos(radians) + dy * Math.sin(radians)) / artScale + resolution / 2);
      const y = Math.floor((dy * Math.cos(radians) - dx * Math.sin(radians)) / artScale + resolution / 2);
      if (x < 0 || y < 0 || x >= resolution || y >= resolution || image.stdout[4 * (y * resolution + x) + 3] < 128) continue;
      low = Math.min(low, resolution - row - 1);
      high = Math.max(high, resolution - row);
    }
    lower.push(low);
    upper.push(high);
  }
  if (!upper.some(Boolean)) throw Error(`Empty sticker: ${file}`);
  const pad = Math.min(...lower);
  const footprint = { tilt, pad, lower: lower.map((v, i) => upper[i] ? v - pad : 0), upper: upper.map(v => Math.max(0, v - pad)) };
  rows.push(`  "${file}": ${JSON.stringify(footprint)},`);
}

writeFileSync(new URL("../lib/fridge-footprints.ts", import.meta.url), [
  "// Generated from the sticker artwork by scripts/build-fridge-footprints.mjs.",
  `export const footprintResolution = ${resolution};`, `export const fridgeArtScale = ${artScale};`,
  "export type Footprint = { tilt: number; pad: number; lower: number[]; upper: number[] };",
  "export const fridgeFootprints: Record<string, Footprint> = {", ...rows, "};", "",
].join("\n"));
