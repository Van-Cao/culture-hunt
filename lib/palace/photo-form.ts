import { GameError } from "./store";
const MAX_BODY = 6 * 1024 * 1024;
export async function boundedForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data"))
    throw new GameError("Gửi ảnh bằng biểu mẫu. / Use a multipart photo form.", 400, "bad_format");
  const reader = request.body?.getReader();
  if (!reader) throw new GameError("Thiếu ảnh. / Missing photo.", 400, "bad_format");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new GameError(
        "Ảnh tối đa 5 MB. / Maximum photo size is 5 MB.",
        413,
        "too_large",
      );
    }
    chunks.push(value);
  }
  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": request.headers.get("content-type")! },
    }).formData();
  } catch {
    throw new GameError("Biểu mẫu không hợp lệ. / Invalid photo form.", 400, "bad_format");
  }
}
