import { checkOrigin, playerId, gameResponse, gameError } from "@/lib/palace/http";
import { GameError, requireAvailable, recordRecognition, readState } from "@/lib/palace/store";
import { identifyRadioPhoto } from "@/lib/palace/radio-recognition";
import { boundedForm } from "@/lib/palace/photo-form";
const scans = new Map<string, number>();
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const owner = await playerId();
    const now = Date.now();
    for (const [key, until] of scans) if (until <= now) scans.delete(key);
    if (scans.has(owner)) throw new GameError("Đang kiểm tra ảnh. Hãy thử lại sau. / Please retry shortly.", 429);
    scans.set(owner, now + 1500);
    const form = await boundedForm(request), runId = form.get("runId");
    if (typeof runId !== "string" || runId.length > 100) throw new GameError("Lượt chơi không hợp lệ. / Invalid run.");
    await requireAvailable(owner, runId, "bunker");
    const state = await readState(owner);
    if (!state.runs.find(run => run.id === runId)?.visits.bunker) throw new GameError("Nhận diện tầng hầm trước. / Identify the bunker first.", 409);
    const sample = form.get("demo") === "radio";
    let verified = sample;
    let mode: "sample" | "reference" | "openai" = "sample";
    if (!sample) {
      const photo = form.get("photo");
      if (!(photo instanceof File) || !photo.size || photo.size > 5 * 1024 * 1024) throw new GameError("Chọn ảnh tối đa 5 MB. / Choose a photo up to 5 MB.");
      const result = await identifyRadioPhoto(Buffer.from(await photo.arrayBuffer()));
      verified = result.verified; mode = result.mode;
    }
    await recordRecognition(owner, runId, "bunker", mode, verified ? sample ? "radio:sample" : "radio:verified" : "radio:unknown", verified ? "bunker" : null);
    return gameResponse({ verified, mode, reason: verified ? "Đã xác thực. / Verified." : "Chưa khớp máy vô tuyến. Hãy chụp rõ cụm máy hoặc dùng ảnh mẫu. / No radio match. Take a clearer photo or use the sample." });
  } catch (error) { return gameError(error); }
}
