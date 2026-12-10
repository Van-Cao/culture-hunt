import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { prepareImage } from "./recognition";

async function signature(image: Buffer) {
  return sharp(image).resize(32, 32, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer();
}

/**
 * The Palace model only knows the five rooms (radio sets are "other" to it), so the bunker radio
 * is verified against its reference photo; the sample photo remains the fallback in the game.
 */
export async function identifyRadioPhoto(buffer: Buffer): Promise<{ verified: boolean; mode: "reference" }> {
  const image = await prepareImage(buffer);
  const reference = await prepareImage(await readFile(join(process.cwd(), "public/images/stations/tang-ham/m4-may-vo-tuyen-demo.jpg")));
  const [a, b] = await Promise.all([signature(image), signature(reference)]);
  const distance = Math.sqrt(a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0) / a.length);
  return { verified: distance < 8, mode: "reference" };
}
