import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCheckpoints, type CheckpointId } from "./checkpoints";
import { identifyWithYolo } from "./yolo";
import { GameError } from "./store";
import type { RecognitionResult } from "./types";

type Reference = { id: CheckpointId; pixels: Buffer };
let references: Promise<Reference[]> | undefined;
export async function prepareImage(buffer: Buffer) {
  try {
    const image = sharp(buffer, { limitInputPixels: 25_000_000 }).rotate();
    const metadata = await image.metadata();
    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width < 64 ||
      metadata.height < 64 ||
      !["jpeg", "png", "webp"].includes(metadata.format || "")
    ) {
      throw new Error("Unsupported image");
    }
    return await image
      .resize({
        width: 1280,
        height: 1280,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new GameError(
      "Ảnh không đọc được. Chọn JPG, PNG hoặc WebP từ 64px trở lên. / Choose a readable JPG, PNG or WebP image, at least 64px.",
      400,
      "bad_format",
    );
  }
}
async function referenceSet() {
  if (!references)
    references = Promise.all(
      getCheckpoints("en").map(async (c) => {
        const image = await prepareImage(
          await readFile(join(process.cwd(), "public", c.photo)),
        );
        return { id: c.id, pixels: await signature(image) };
      }),
    ).catch((error) => {
      references = undefined;
      throw error;
    });
  return references;
}
async function signature(image: Buffer) {
  return sharp(image)
    .resize(32, 32, { fit: "fill" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
}
function distance(a: Buffer, b: Buffer) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum / a.length);
}

// A near-duplicate check recognises the bundled reference photos instantly, without running the model.
export async function identifyPhoto(
  buffer: Buffer,
): Promise<RecognitionResult> {
  const image = await prepareImage(buffer);
  const pixels = await signature(image);
  const refs = await referenceSet();
  const ranked = refs
    .map((r) => ({ id: r.id, distance: distance(pixels, r.pixels) }))
    .sort((a, b) => a.distance - b.distance);
  if (ranked[0].distance < 8 && ranked[1].distance - ranked[0].distance > 5) {
    return {
      status: "matched",
      checkpointId: ranked[0].id,
      mode: "reference",
      reason_code: null,
      reason:
        "Ảnh khớp ảnh tham chiếu đã lưu. / Photo matches a saved reference image.",
    };
  }
  try {
    // Everything that is not a near-identical reference goes to the Palace v5 YOLO model.
    return await identifyWithYolo(buffer);
  } catch (error) {
    if (error instanceof GameError) throw error;
    return {
      status: "unknown",
      checkpointId: null,
      mode: "yolo",
      reason_code: "ai_unavailable",
      reason:
        "AI tạm thời chưa chạy được. Hãy thử lại hoặc dùng bộ ảnh mẫu. / Recognition is unavailable. Retry or use the reference photo kit.",
    };
  }
}
