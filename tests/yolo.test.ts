import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decide, inspectPhoto, type YoloInspection } from "../lib/palace/yolo";
import policy from "../content/palace/vision-model.json";

// Probabilities from the trainer's PyTorch model on the same photos (exported ONNX matched exactly).
const python: [string, string, number][] = [
  ["public/images/palace-exterior.webp", "facade", 1],
  ["public/images/palace/reception.webp", "reception", 1],
  ["public/images/palace/cabinet.webp", "cabinet", 1],
  ["public/images/palace/rooftop.webp", "rooftop", 1],
  ["public/images/palace/bunker.webp", "bunker", 1],
  ["public/images/stations/tang-ham/war-room.webp", "other", 1],
];

test("the Palace model reproduces the trainer's predictions", async () => {
  for (const [path, label, probability] of python) {
    const raw = await inspectPhoto(await readFile(path));
    assert.equal(raw.predicted, label, path);
    assert.ok(Math.abs(raw.probabilities[label] - probability) < 0.01, path);
    const result = decide(raw);
    assert.equal(result.mode, "yolo");
    assert.equal(result.checkpointId, label === "other" ? null : label, path);
  }
});

function inspection(probabilities: Record<string, number>, qualityReasons: YoloInspection["qualityReasons"] = []): YoloInspection {
  const ranked = Object.entries(probabilities).sort((a, b) => b[1] - a[1]);
  return { predicted: ranked[0][0], confidence: ranked[0][1], margin: ranked[0][1] - (ranked[1]?.[1] ?? 0), probabilities, qualityReasons };
}

test("the abstention policy never forces an uncertain photo into a match", () => {
  assert.equal(policy.classes.length, 6);
  assert.equal(decide(inspection({ rooftop: 0.95, facade: 0.05 })).checkpointId, "rooftop");
  assert.equal(decide(inspection({ rooftop: 0.8, facade: 0.2 })).reason_code, "ambiguous");
  assert.equal(decide(inspection({ rooftop: 0.86, facade: 0.4 })).reason_code, "ambiguous");
  assert.equal(decide(inspection({ other: 0.99, facade: 0.01 })).reason_code, "no_match");
  const dark = decide(inspection({ rooftop: 1 }, ["image_exposure_unusable"]));
  assert.equal(dark.reason_code, "poor_photo");
  assert.equal(dark.checkpointId, null);
});
