import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCheckpoints, isCheckpointId } from "@/lib/palace/checkpoints";
import {
  playerId,
  checkOrigin,
  gameResponse,
  gameError,
} from "@/lib/palace/http";
import {
  GameError,
  requireAvailable,
  recordRecognition,
} from "@/lib/palace/store";
import { identifyPhoto } from "@/lib/palace/recognition";
import { boundedForm } from "@/lib/palace/photo-form";
import type { RecognitionResult } from "@/lib/palace/types";

const limits = new Map<string, { count: number; until: number }>();
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const owner = await playerId();
    const now = Date.now();
    // Bound this process-local demo throttle. A deployed multi-replica service needs shared rate limiting.
    for (const [key, entry] of limits)
      if (entry.until <= now) limits.delete(key);
    const limit = limits.get(owner) || { count: 0, until: now + 60_000 };
    if (limit.count >= 20)
      throw new GameError(
        "Bạn quét hơi nhanh. / Too many scans.",
        429,
        "rate_limited",
        Math.ceil((limit.until - now) / 1000),
      );
    limit.count++;
    limits.set(owner, limit);
    const form = await boundedForm(request);
    const runId = form.get("runId"),
      checkpointId = form.get("checkpointId");
    if (typeof runId !== "string" || !isCheckpointId(checkpointId))
      throw new GameError("Checkpoint không hợp lệ. / Invalid checkpoint.");
    await requireAvailable(owner, runId, checkpointId);
    let recognition: RecognitionResult;
    const sampleId = form.get("sampleId");
    if (sampleId !== null) {
      if (!isCheckpointId(sampleId))
        throw new GameError("Ảnh mẫu không hợp lệ. / Invalid sample.");
      // Explicit, labeled reference mode. This request is never presented as an AI inference.
      await readFile(
        join(
          process.cwd(),
          "public",
          getCheckpoints().find((c) => c.id === sampleId)!.photo,
        ),
      );
      recognition = {
        status: "matched",
        checkpointId: sampleId,
        mode: "sample",
        reason_code: null,
        reason:
          "Đã đối chiếu ảnh mẫu của checkpoint. / Bundled checkpoint reference selected.",
      };
    } else {
      const photo = form.get("photo");
      if (!(photo instanceof File) || !photo.size)
        throw new GameError("Thiếu ảnh hợp lệ. / Missing valid photo.", 400, "bad_format");
      if (photo.size > 5 * 1024 * 1024)
        throw new GameError(
          "Chọn ảnh tối đa 5 MB. / Select a photo up to 5 MB.",
          400,
          "too_large",
        );
      recognition = await identifyPhoto(Buffer.from(await photo.arrayBuffer()));
    }
    if (
      recognition.status === "matched" &&
      recognition.checkpointId !== checkpointId
    )
      recognition = {
        ...recognition,
        status: "mismatch",
        reason_code: "other_checkpoint",
        reason:
          "Ảnh thuộc một checkpoint khác. Hãy kiểm tra gợi ý của điểm hiện tại. / This is another checkpoint. Check the current clue.",
      };
    const state = await recordRecognition(
      owner,
      runId,
      checkpointId,
      recognition.mode,
      recognition.status,
      recognition.checkpointId,
    );
    return gameResponse({ recognition, state });
  } catch (error) {
    return gameError(error);
  }
}
