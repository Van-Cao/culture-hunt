import sharp, { type Sharp } from "sharp";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import * as ort from "onnxruntime-web";
import policy from "@/content/palace/vision-model.json";
import { isCheckpointId, type CheckpointId } from "./checkpoints";
import { GameError } from "./store";
import type { RecognitionResult } from "./types";

/**
 * Palace v5: a YOLO image classifier (6 classes: the five checkpoints and "other"), exported to ONNX
 * and run on the server with the WebAssembly runtime, which fits a Vercel function.
 * It mirrors the trainer's Python predictor: full-frame 320×320 RGB input, then a conservative
 * abstention policy (min probability and min top-2 margin) so uncertain photos are never forced
 * into a match.
 */

export type YoloInspection = {
  predicted: string;
  confidence: number;
  margin: number;
  probabilities: Record<string, number>;
  qualityReasons: QualityReason[];
};
type QualityReason = "image_too_small" | "image_has_too_little_detail" | "image_exposure_unusable";

const size = policy.image_size;
let session: Promise<ort.InferenceSession> | undefined;

function loadSession() {
  session ||= (async () => {
    const bytes = await readFile(join(process.cwd(), "models", "palace-v5.onnx"));
    if (createHash("sha256").update(bytes).digest("hex") !== policy.model_sha256)
      throw new Error("Palace model checksum does not match its policy");
    // Serverless functions get one CPU; worker threads would only add start-up time.
    ort.env.wasm.numThreads = 1;
    const created = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
    if (created.outputNames.length !== 1) throw new Error("Unexpected Palace model outputs");
    return created;
  })().catch(error => { session = undefined; throw error; });
  return session;
}

/** EXIF-rotated RGB pixels, rejecting files the trainer's predictor would also reject. */
async function decode(buffer: Buffer) {
  try {
    const image = sharp(buffer, { limitInputPixels: 25_000_000 }).rotate();
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height || !["jpeg", "png", "webp"].includes(metadata.format || "")) throw new Error("format");
    return image.removeAlpha().toColourspace("srgb");
  } catch {
    throw new GameError(
      "Ảnh không đọc được. Chọn JPG, PNG hoặc WebP. / Choose a readable JPG, PNG or WebP image.",
      400,
      "bad_format",
    );
  }
}

/** The predictor's usability checks: tiny images, flat images, and badly over/under-exposed ones. */
async function quality(image: Sharp): Promise<QualityReason[]> {
  const { data, info } = await image.clone().resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  const original = await image.clone().metadata();
  const pixels = info.width * info.height;
  let sum = 0, squares = 0;
  for (let i = 0; i < pixels; i++) {
    // ITU-R 601 luma, as PIL's convert("L").
    const luma = (data[i * 3] * 299 + data[i * 3 + 1] * 587 + data[i * 3 + 2] * 114) / 1000;
    sum += luma; squares += luma * luma;
  }
  const mean = sum / pixels, std = Math.sqrt(Math.max(0, squares / pixels - mean * mean));
  const reasons: QualityReason[] = [];
  const width = original.autoOrient?.width ?? original.width ?? 0, height = original.autoOrient?.height ?? original.height ?? 0;
  if (Math.min(width, height) < 64) reasons.push("image_too_small");
  if (std < 8) reasons.push("image_has_too_little_detail");
  if (mean < 15 || mean > 245) reasons.push("image_exposure_unusable");
  return reasons;
}

export async function inspectPhoto(buffer: Buffer): Promise<YoloInspection> {
  const image = await decode(buffer);
  const [qualityReasons, pixels, model] = await Promise.all([
    quality(image),
    image.clone().resize(size, size, { fit: "fill", kernel: "linear" }).raw().toBuffer(),
    loadSession(),
  ]);
  // HWC uint8 → NCHW float [0,1].
  const input = new Float32Array(3 * size * size);
  for (let i = 0; i < size * size; i++)
    for (let c = 0; c < 3; c++) input[c * size * size + i] = pixels[i * 3 + c] / 255;
  const outputs = await model.run({ [model.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, size, size]) });
  const scores = Array.from(outputs[model.outputNames[0]].data as Float32Array);
  const ranked = scores.map((score, index) => ({ score, name: policy.classes[index] })).sort((a, b) => b.score - a.score);
  return {
    predicted: ranked[0].name,
    confidence: ranked[0].score,
    margin: ranked[0].score - ranked[1].score,
    probabilities: Object.fromEntries(policy.classes.map((name, index) => [name, scores[index]])),
    qualityReasons,
  };
}

/** The trainer's abstention policy, mapped onto the game's recognition result. */
export function decide(raw: YoloInspection): RecognitionResult {
  const base = { mode: "yolo" as const };
  if (raw.qualityReasons.length)
    return { ...base, status: "unknown", checkpointId: null, reason_code: "poor_photo",
      reason: "Ảnh quá tối, quá sáng hoặc quá mờ để nhận diện. / The photo is too dark, too bright or too blurry to recognise." };
  if (raw.predicted === "other" || !isCheckpointId(raw.predicted) || !policy.enabled_checkpoints.includes(raw.predicted))
    return { ...base, status: "unknown", checkpointId: null, reason_code: "no_match",
      reason: "Ảnh không giống trạm nào trong Dinh. / The photo does not look like a Palace checkpoint." };
  if (raw.confidence < policy.min_probability || raw.margin < policy.min_margin)
    return { ...base, status: "ambiguous", checkpointId: null, reason_code: "ambiguous",
      reason: "AI chưa đủ chắc chắn. Hãy chụp rõ toàn cảnh hơn. / The model is not sure yet. Capture a clearer, wider view." };
  return { ...base, status: "matched", checkpointId: raw.predicted as CheckpointId, reason_code: null,
    reason: "AI đã nhận ra trạm này. / The model recognised this checkpoint." };
}

export async function identifyWithYolo(buffer: Buffer): Promise<RecognitionResult> {
  return decide(await inspectPhoto(buffer));
}
