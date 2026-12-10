// Register supplied originals and downloaded source photographs without upscaling.
import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
const file = "content/palace/stations/assets.json";
const manifest = JSON.parse(await readFile(file, "utf8"));
const learning = JSON.parse(await readFile("content/palace/learning-assets.json", "utf8"));
// Keep every supplied PNG byte-for-byte; serve efficient derivatives in the UI.
for (const name of await readdir("public/images/stations/san-thuong")) {
  if (name.endsWith(".png")) await sharp(`public/images/stations/san-thuong/${name}`).resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true }).webp({ quality: 90 }).toFile(`public/images/stations/san-thuong/${name.replace(/\.png$/, ".webp")}`);
}
for (const folder of ["san-thuong", "tang-ham"]) for (const name of await readdir(`public/images/stations/${folder}`)) {
  const path = `/images/stations/${folder}/${name}`;
  let source = { source: "attachment:culture-hunt-codex-stations-4-5/assets", credit: "Tư liệu do người dùng cung cấp", note: "Ảnh hiện vật minh họa các mốc lịch sử; mốc thời gian trên thẻ không phải ngày chụp ảnh." };
  if (name === "bell-xh40-original.jpg") source = { source: "https://commons.wikimedia.org/wiki/File:Bell_XH-40.jpg", download: "https://upload.wikimedia.org/wikipedia/commons/8/83/Bell_XH-40.jpg", credit: "U.S. Army · Public domain · XH-40, nguyên mẫu UH-1" };
  if (name === "m1-nguyen-thanh-trung.jpg") source = { source: "https://nhandan.vn/special/AH-Nguyen-Thanh-Trung/", download: "https://nhandan.vn/special/AH-Nguyen-Thanh-Trung/assets/1TqIZ4NhiG/dat-22-4096x2621.jpg", credit: "Báo Nhân Dân · Chân dung phi công Nguyễn Thành Trung" };
  if (name === "m4-may-vo-tuyen-demo.jpg") source = { source: "https://kienthuc.net.vn/di-san/dia-dao-tru-an-cua-chop-bu-che-do-sai-gon-gio-the-nao-321866.html", download: manifest[path].download, credit: "Kiến Thức · Phòng chứa đài phát vô tuyến, tầng hầm Dinh Độc Lập · Giữ nguyên watermark" };
  if (name === "panorama.webp") source = { ...learning.bunker };
  const data = await readFile(`public${path}`), meta = await sharp(data).metadata();
  manifest[path] = { ...source, width: meta.width, height: meta.height, sha256: createHash("sha256").update(data).digest("hex") };
}
await writeFile(file, JSON.stringify(manifest, null, 2) + "\n");
