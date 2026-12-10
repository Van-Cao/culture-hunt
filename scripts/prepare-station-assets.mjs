// Deterministic crops/annotations of credited source photographs; never upscale.
// Missing extra source photographs are fetched to output/reference-inspection/.
import sharp from "sharp";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";

const existing = JSON.parse(await readFile("content/palace/learning-assets.json", "utf8"));
const savedManifest = JSON.parse(await readFile("content/palace/stations/assets.json", "utf8"));
const manifest = { ...savedManifest };
const base = "/images/stations/";
const reception = base + "phong-khanh-tiet/";
const cabinet = base + "phong-noi-cac/";
function prior(key) { const entry = existing[key]; return { ...entry, file: "public" + entry.src, ...(entry.credit.includes("CC BY-SA") ? { license: "https://creativecommons.org/licenses/by-sa/3.0/" } : entry.credit.includes("CC BY 2.0") ? { license: "https://creativecommons.org/licenses/by/2.0/" } : {}) }; }
async function asset(path, source, { crop, overlay, note = "Local JPEG conversion; no upscaling" } = {}) {
  let pipeline = sharp(source.file).rotate();
  if (crop) pipeline = pipeline.extract(crop);
  if (overlay) pipeline = pipeline.composite([{ input: Buffer.from(overlay) }]);
  pipeline = path.endsWith(".png") ? pipeline.png() : pipeline.jpeg({ quality: 93, mozjpeg: true });
  const data = await pipeline.toBuffer();
  await mkdir("public" + path.slice(0, path.lastIndexOf("/")), { recursive: true });
  await writeFile("public" + path, data);
  const meta = await sharp(data).metadata();
  manifest[path] = { source: source.source, download: source.download, credit: source.credit, ...(source.license ? { license: source.license } : {}), width: meta.width, height: meta.height, sha256: createHash("sha256").update(data).digest("hex"), note };
}
await asset(reception + "panorama.jpg", prior("reception"));
for (const name of ["m1-sanh-chinh.png", "m1-sanh-chinh-answer.png"]) {
 const path = reception + name;
 const bytes = await readFile("public" + path);
 manifest[path] = { ...savedManifest[path], sha256: createHash("sha256").update(bytes).digest("hex") };
}
// Preserve the bundled local clue illustrations; never substitute stock photos.
for (const name of ["m3-den.png", "m3-chum-nho.png"]) {
 const key = reception + name;
 const bytes = await readFile("public" + key);
 manifest[key] = { ...savedManifest[key], sha256: createHash("sha256").update(bytes).digest("hex") };
}
await asset(reception + "m3-den-chum-pha-le.jpg", prior("reception"), { crop: { left: 1540, top: 100, width: 680, height: 460 }, note: "Crystal chandelier detail cropped from the Reception Hall photograph · CC BY 2.0" });
await asset(reception + "m4-viet-nam-quoc-to.jpg", prior("painting"));
await asset(reception + "m4-van-lang-zoom.jpg", prior("painting"), { crop: { left: 2510, top: 1230, width: 450, height: 350 }, note: "Văn Lang inscription on the scroll below and right of the king, not the raised pen · CC BY-SA 3.0" });
await asset(reception + "m4-crop-chu.jpg", prior("painting"), { crop: { left: 2510, top: 1230, width: 450, height: 350 }, note: "Inscription crop · CC BY-SA 3.0" });
await asset(reception + "m4-crop-dau.jpg", prior("painting"), { crop: { left: 3460, top: 1250, width: 240, height: 285 }, note: "Artist seal and signature crop · CC BY-SA 3.0" });
await asset(reception + "m4-crop-khung.jpg", prior("painting"), { crop: { left: 280, top: 700, width: 650, height: 650 }, note: "Attendants crop · CC BY-SA 3.0" });
for (const name of ["panorama.jpg", "m1-ban-hop-micro.jpg", "m2-bo-cuc-phong.jpg", "m3-ban-bau-duc.jpg"]) await asset(cabinet + name, prior("cabinet"));
// Labels sit on the ten visible microphone bases in this exact 2000 × 1277 photo.
const points = [[49,68.2],[39.9,59.6],[40.7,55],[42.5,52.1],[44.8,50.8],[49.5,49.5],[54.4,50.8],[56.5,52.4],[58.3,55],[58.3,59.6]];
const marks = points.map(([x,y],i) => `<g transform="translate(${x*20} ${y*12.77})"><circle r="18" fill="#f5ecd5" stroke="#183a2c" stroke-width="3"/><text text-anchor="middle" y="6" font-family="sans-serif" font-size="18" font-weight="bold" fill="#183a2c">${i+1}</text></g>`).join("");
await asset(cabinet + "m1-ban-hop-10-micro-marked.jpg", prior("cabinet"), { overlay: `<svg width="2000" height="1277" xmlns="http://www.w3.org/2000/svg">${marks}</svg>`, note: "Ten numbered microphone bases, hand-checked against this exact photograph" });
await writeFile("content/palace/stations/assets.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(`Prepared ${Object.keys(manifest).length} credited station assets.`);
