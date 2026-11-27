// Build transparent mobile loops from the same finished atlas as the desktop shader.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { homeCelestialRegions as atlas } from "../src/data/home-celestial-regions.ts";

const directory = resolve(import.meta.dirname, "../public/assets/home-celestials-v8");
const widths = { projects: 224, ideas: 264, writing: 176 };
// Match smoothstep(0.02, 0.98, mask) in the WebGL compositor.
const t = "clip((val/255-0.02)/0.96,0,1)";
for (const [name, { region: [x, y, width, height] }] of Object.entries(atlas.subjects)) {
  const filter = [
    "[0:v]fps=10,split[color][mask]",
    `[color]crop=${width}:${height}:${x}:${y},format=rgba[rgb]`,
    `[mask]crop=${width}:${height}:${x}:${y + atlas.height},format=rgb24,extractplanes=r,lut=y='${t}*${t}*(3-2*${t})*255'[alpha]`,
    `[rgb][alpha]alphamerge,scale=${widths[name]}:-1:flags=lanczos,format=bgra[out]`,
  ].join(";");
  execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", "-i", resolve(directory, "scene-alpha-packed.mp4"),
    "-filter_complex", filter, "-map", "[out]", "-an", "-c:v", "libwebp_anim",
    "-quality", "64", "-compression_level", "5", "-loop", "0", resolve(directory, `${name}-motion.webp`),
  ], { stdio: "inherit" });
}
