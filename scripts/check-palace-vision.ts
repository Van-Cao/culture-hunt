import { readFile } from "node:fs/promises";
import { decide, inspectPhoto } from "../lib/palace/yolo";

// Runs the bundled Palace model on known photos and fails if a checkpoint photo is missed.
const photos: [string, string, string | null][] = [
  ["facade", "public/images/palace-exterior.webp", "facade"],
  ["rooftop", "public/images/palace/rooftop.webp", "rooftop"],
  ["bunker-war-room", "public/images/stations/tang-ham/war-room.webp", null],
  ["hcmus-campus", "public/images/hcmus-campus.webp", null],
];

async function main() {
  for (const [name, path, expected] of photos) {
    const raw = await inspectPhoto(await readFile(path));
    const result = decide(raw);
    console.log(JSON.stringify({ photo: name, predicted: raw.predicted, confidence: Number(raw.confidence.toFixed(4)), status: result.status, checkpointId: result.checkpointId }));
    if (expected && result.checkpointId !== expected) process.exitCode = 1;
  }
}
void main();
