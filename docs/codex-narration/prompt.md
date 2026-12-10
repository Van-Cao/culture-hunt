# Codex: Gắn thuyết minh audio cho 5 trạm Dinh Độc Lập

**Mục tiêu:** khi giải xong một trạm, màn hình câu chuyện có trình phát thuyết minh đẹp và mượt, tự phát đúng file theo ngôn ngữ VI/EN. Phần chữ trên màn hình khớp đúng với lời đọc.

Đọc `AGENTS.md` trước. Chỉ sửa trong phạm vi được liệt kê dưới đây.

## Hiện trạng (đã kiểm tra)

**Audio:**
- 10 file MP3 mới, đọc bằng Gemini TTS, **đã nằm sẵn** trong `public/audio/palace-learning/{facade|reception|cabinet|rooftop|bunker}-{vi|en}.mp3`. Định dạng mono 96 kbps, 63–80 giây mỗi file.
- **Không** tạo lại hay nén lại các file này.

**Kịch bản gốc:** `docs/audio-scripts/palace-narration.md`, ở các mục "Lời đọc – Tiếng Việt" và "Lời đọc – English".

**Màn hình câu chuyện:** `components/palace/CheckpointStory.tsx`
- Không render trình phát nào cả.
- Với 4 trạm puzzle, chữ lấy từ `station.completion.storyParagraphs` trong `lib/palace/stations/configs.ts` và `terminal-configs.ts`.
- Với trạm facade, chữ lấy từ `content/palace/stories-v3.json`.
- Component này được mount với `key={selectedId-locale}` (`PalaceExperience.tsx`), nên đổi ngôn ngữ là remount.

**Trình phát cũ:** `components/palace/stations/StationNarration.tsx`
- Không được dùng ở đâu.
- Có nhánh fallback `speechSynthesis` (giọng máy, người dùng không muốn) và một request `fetch HEAD` thừa.

**Dữ liệu cũ:**
- `audioSrc` trong configs trỏ tới `/audio/stations/...`, là file không tồn tại.
- `public/audio/palace-learning/manifest.json` và `tests/narration.test.ts` vẫn mô tả bản demo cũ, nên test đang fail vì sai bytes, sai sha và quá 60 giây.

## 1. Một nguồn chữ duy nhất: `content/palace/stories-v3.json`

- Đổi `version` thành `"palace-stories-v4-narration"`.
- Cấu trúc mỗi `stories[id][locale]` thành `{ "title": string, "paragraphs": string[] }`, bỏ `text`.
- `voices` đổi thành `{ "vi": "Gemini TTS", "en": "Gemini TTS" }`.
- `paragraphs` chép **nguyên văn** từ "Lời đọc" của trạm tương ứng trong `docs/audio-scripts/palace-narration.md`:
  - mỗi khối cách nhau bằng dòng trống là một phần tử;
  - **xóa thẻ `[short pause]` và khoảng trắng thừa quanh nó**;
  - giữ nguyên dấu `…`.
- Title:

| id | vi | en |
|---|---|---|
| facade | Từ đổ nát đến hưng thịnh | From ruin to renewal |
| reception | Một bức tranh, một tấm lòng | A painting given from the heart |
| cabinet | Phiên họp cuối cùng | The final meeting |
| rooftop | Một sân thượng, hai câu chuyện | One rooftop, two stories |
| bunker | Nhân chứng dưới lòng đất | A silent witness underground |

**Dọn dữ liệu cũ:**
- Xóa `audioSrc`, `storyTitle` và `storyParagraphs` khỏi station configs, khỏi type `completion` trong `lib/palace/stations/types.ts` và khỏi `tests/terminal-stations.test.ts`. Chỉ xóa nếu không còn nơi nào khác dùng (kiểm tra bằng grep).
- Xóa các key dịch EN không còn dùng tương ứng trong `content/palace/stations/en.json` và `terminal-en.json`.
- Giữ nguyên `listenStoryLabel`, `readStoryLabel`, `continueLabel` nếu vẫn còn được dùng.
- **Không** đụng `lib/hcmus`, `components/UI/StoryCard.tsx`, `components/UI/game-data.ts`, `stories.json` và `public/audio/palace/`. Đó là campus HCMUS hoặc archive.

`CheckpointStory` lấy `title` và `paragraphs` từ `stories-v3.json` cho **cả 5 trạm**.

## 2. Manifest và test

**`public/audio/palace-learning/manifest.json`:**
- `version` khớp với stories.
- Mỗi track có các trường sau:

```json
{
  "src": "...",
  "voice": "Gemini TTS",
  "provider": "Google Gemini TTS (AI Studio)",
  "duration": <số giây đo thật, 2 chữ số thập phân>,
  "bytes": <đo thật>,
  "textSha256": <sha256 của paragraphs.join("\n\n")>
}
```

- Đo bằng script Node một lần. Có thể dùng `music-metadata` qua `npx`, hoặc tự parse MP3 frame header. **Không** thêm dependency vào `package.json`.
- Thêm vào mỗi track trường `"paragraphStarts": number[]`, là mốc giây bắt đầu của từng đoạn, tính theo tỉ lệ số ký tự cộng dồn × duration và làm tròn 0.1. Đây là mốc gần đúng, dùng để highlight đoạn đang đọc.

**`tests/narration.test.ts`:**
- sha tính trên `paragraphs.join("\n\n")`;
- `duration` nằm trong khoảng 30–120 giây cho mọi trạm;
- `paragraphStarts.length === paragraphs.length`, bắt đầu bằng `0`, tăng dần và nhỏ hơn duration;
- vẫn kiểm tra header MP3 và bytes.

**`scripts/generate-palace-audio.py`:** thêm guard. Nếu track trong manifest có `provider` bắt đầu bằng `"Google Gemini"` thì **bỏ qua, không ghi đè**, trừ khi có cờ `--force`. Ghi chú ở docstring rằng bản Gemini được tạo thủ công trong AI Studio.

## 3. Trình phát: viết lại `StationNarration.tsx` thành `NarrationPlayer`

Đổi tên file thành `components/palace/NarrationPlayer.tsx` và sửa import. Props:

```ts
{ src: string; duration: number; paragraphStarts: number[]; title: string; onParagraph?: (i: number) => void; onSeekReady?: (seek: (sec: number) => void) => void }
```

**Hành vi:**
- **Không tự phát.** Chỉ phát khi người dùng bấm.
- `<audio preload="none">`. Tổng thời lượng lấy từ prop `duration` của manifest, nên không tốn data trước khi bấm. Khi có `loadedmetadata` thì dùng giá trị thật.
- Bỏ hoàn toàn `speechSynthesis` và `fetch HEAD`. Nếu `onError`: nút bị disable và hiện dòng `role="status"`: "Chưa phát được bản thu. Bạn vẫn có thể đọc câu chuyện bên dưới." / "The recording can't play right now. The full story is below."
- Trạng thái: `idle | loading (waiting/stalled) | playing | paused | ended | error`. Khi `loading`, nút play hiện vòng xoay mảnh 2px thay cho icon.
- `ended`: icon đổi thành ↺ "Nghe lại". Bấm thì phát từ 0.
- Unmount (rời màn story, đổi trạm, đổi ngôn ngữ do remount) thì `pause()` và gỡ `src`. **Không** pause khi tab bị ẩn, để người chơi tắt màn hình đi bộ vẫn nghe tiếp được.
- **Media Session API**, nếu trình duyệt hỗ trợ: `metadata = { title, artist: "Culture Hunt · Dinh Độc Lập", artwork: ảnh checkpoint }`. Gắn action `play`, `pause`, `seekbackward` (10 giây), `seekforward` (10 giây). Làm vậy để màn hình khóa của điện thoại có nút điều khiển.
- Phím tắt khi focus trong player: `←` / `→` tua 5 giây. Nút play là `<button>` thật.
- Mỗi khi `timeupdate` đổi đoạn (so với `paragraphStarts`) thì gọi `onParagraph(i)`.

**Giao diện** (giữ palette xanh rêu của màn story; dùng lại `.narration-wave` đang có trong `minigames.css`):

```
┌──────────────────────────────────────────────┐
│ (▶)  Nghe câu chuyện              ▂▅▃▆▂      │
│ 56px Thuyết minh · 1:05                       │
│ ━━━━━━━━━━●───────────────────  0:23 / 1:05  │
└──────────────────────────────────────────────┘
```

- **Khung:** `.narration-player`, nền `#f1f3e7`, viền `1px #cbd4bf`, bo góc 12px, padding `16px 18px`, `margin-top:16px`, nằm **ngay dưới h2 title**, trên phần transcript.
- **Nút play:** 56px tròn, nền `#254b3b`, icon `#fff0c6` cỡ 22.
  - Hover/active: `scale(.96)`, transition 150ms.
  - Khi đang phát: vòng sáng `box-shadow 0 0 0 6px rgba(69,106,64,.15)` nhịp thở 1.6s.
- **Nhãn:** dòng 1 font Lora (`var(--font-editorial)`) 17px màu `#173527`: "Nghe câu chuyện" / "Listen to the story". Dòng 2 13px màu `#52654c`: "Thuyết minh · m:ss".
- **Thanh tiến trình:** `<input type="range">` tự style.
  - Track cao 4px, nền `#d6dccb`, phần đã phát `#456a40` qua `--p` và `linear-gradient`.
  - Thumb 14px, `#254b3b`, viền trắng 2px. Thumb ẩn (`scale 0`) khi idle, hiện khi hover, focus hoặc đang phát.
  - Vùng chạm cao 32px.
  - `aria-valuetext` dạng "0:23 trên 1:05" / "0:23 of 1:05".
- **Thời gian:** JetBrains Mono (`var(--font-field-mono)`) 12px, `tabular-nums`, căn phải.
- **Mobile ≤450px:** nút play 52px, padding 14px, mọi thứ vẫn trên một khối, không tràn ngang ở 320px.
- `prefers-reduced-motion`: tắt nhịp thở và sóng, chỉ đổi icon.
- Xóa CSS `.checkpoint-audio*` không còn dùng trong `minigames.css`. Viết CSS mới vào cùng file, dưới comment `/* Narration player */`.

## 4. Transcript đồng bộ trong `CheckpointStory`

- Render `paragraphs` thành `<p className="checkpoint-story-transcript">` như cũ.
- Khi player đã bắt đầu (position > 0):
  - đoạn hiện tại thêm `.is-current` (màu `#173527`, vạch trái `2px #8aa27a`, `padding-left 12px`);
  - các đoạn khác màu `#7a8b7b`;
  - `transition: color .35s, border-color .35s`.
- Khi idle thì mọi đoạn giữ màu bình thường.
- **Không** tự cuộn trang theo đoạn đang đọc.
- Bấm vào một đoạn khi player đã bắt đầu thì tua tới `paragraphStarts[i]`, nhận hàm seek qua `onSeekReady`. Thêm `cursor:pointer` và `title` "Nghe từ đoạn này" / "Play from here" chỉ khi đã bắt đầu.
- `src`, `duration` và `paragraphStarts` lấy từ `manifest.tracks[id][locale]`.

## Nghiệm thu

- **`npm test` pass hết**, kể cả narration và terminal-stations. Chạy `npx tsc --noEmit` và `npm run lint` không lỗi.
- Chơi xong từng trạm thì thấy player dưới title, đúng file VI/EN. Đổi VI↔EN thì player reset sang file kia.
- Tổng thời lượng hiện ngay khi mở màn, chưa bấm, và Network chưa tải MP3.
- Kiểm tra ở 5 viewport: 320, 375, 414, 768 và 1440px.
  - Không tràn ngang.
  - Thumb kéo được bằng chạm.
  - Highlight đoạn chạy đúng thứ tự.
  - Rời màn story thì tiếng dừng.
- Tìm trong `components/palace` không còn `speechSynthesis` và `StationNarration`.

Báo cáo cuối gồm: danh sách file đã sửa, bảng duration/bytes thực đo của 10 track, và bất kỳ chỗ nào lệch so với prompt kèm lý do.
