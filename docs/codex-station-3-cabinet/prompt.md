# Codex: Hoàn thiện Trạm 03 – Phòng Nội Các + khung câu hỏi mới (phiếu lưu trữ)

## Quy tắc làm việc (tiết kiệm token)
- CHỈ đọc/sửa các file liệt kê bên dưới. Không quét repo, không đổi logic chấm điểm/API/store/đáp án trong `configs.ts`.
- Tái dùng những gì đã có: `QuestionPrompt`, `ZoomableImage` prop `compact`, layout `.pf-craft-layout.is-play` / `.is-result`, board 4:3 của Phòng Khánh Tiết. KHÔNG viết lại.
- Giữ song ngữ `t("vi","en")`. Không đổi bố cục Trạm 01 và 02, ngoại trừ phần dùng chung ở mục 1 và 2.
- Mockup đã duyệt: `docs/codex-station-3-cabinet/options.png` và `mock.html`, **Phương án B** (nửa dưới). Lấy CSS `.qb`, `.stamp`, `.opt` trong `mock.html` làm chuẩn.
- Xong thì chạy `npm run lint` và `npm test`, rồi chụp màn hình kiểm tra (mục Nghiệm thu).

## File liên quan
- `components/palace/QuestionPrompt.tsx`, `components/palace/question-prompt.css`.
- `components/palace/stations/StationCheckpoint.tsx` (board + `.station-tagline`), `StationDiscovery.tsx`, `station-copy.ts`.
- `components/palace/stations/NumberCountInputGame.tsx`, `ChoiceWithVisualGame.tsx`, `SteppedSliderChoicesGame.tsx`, `InteractiveClockEventGame.tsx`, `StationVisuals.tsx` (`MicrophoneStudy`, `OvalTable`).
- `components/palace/stations/stations.css`, `experience-polish.css`.

---

## 1. Thiết kế lại khung câu hỏi (dùng chung mọi trạm): Phiếu lưu trữ
Khung hiện tại (thẻ kem + sọc vàng trái + nhãn mono + bóng đổ) trông "AI" và không hợp vibe. Thay bằng phiếu lưu trữ theo mockup B. **Không tô/gạch dạ từ khóa.** Mục tiêu duy nhất: câu hỏi phải là thứ thấy rõ nhất trên màn hình.

`QuestionPrompt` có API mới `({ index, total, question, kicker? })` và giữ tương thích nơi đang gọi. `kicker` mặc định là `t("Phiếu câu hỏi", "Question card")`. Ở station, truyền `kicker = "Phiếu câu hỏi · " + tên trạm` (desktop); mobile chỉ hiện "Phiếu câu hỏi".

- **Phiếu:** nền `#fbf6e8`, viền `1px solid #c7ad6e`, viền kép bên trong `box-shadow: inset 0 0 0 4px #fbf6e8, inset 0 0 0 5px #dcc89a`, radius 3px, **không** drop-shadow. Padding `22px 92px 22px 24px` (mobile `16px 72px 16px 18px`).
- **Góc trang trí:** `::before` góc trên-trái và `::after` góc dưới-phải. Mỗi góc 14×14px, viền 1.5px `#b08a3e`, chỉ có 2 cạnh, cách mép 8px.
- **Kicker:** 12px Be Vietnam Pro 500, uppercase, letter-spacing .08em, màu `#8a6d2f`. Bỏ font mono.
- **Câu hỏi `<h3>`:** Lora **500** (không dùng 600), `clamp(20px, 1vw + 15px, 26px)/1.3`, màu `#173527`, `text-wrap: balance`, tối đa 3 dòng trên mobile 360px.
- **Con dấu số câu:** tròn 58px (mobile 48px), đặt ở cạnh phải và căn giữa theo chiều dọc, `rotate(-9deg)`, viền `1.5px #a5442f` cộng vòng trong `inset 0 0 0 3px #fbf6e8, inset 0 0 0 4px #a5442f88`, màu `#a5442f`. Bên trong là chữ "CÂU" (8px, letter-spacing .12em) và số `04` (Lora 600, 20px; mobile 16px). Đặt `aria-hidden`, vì screen reader đọc số câu qua text ẩn `sr-only` "Câu hỏi 4 trên 4".
- **Chuyển động:** khi đổi câu, phiếu fade + translateY(6px) 220ms, đồng thời con dấu "đóng" xuống: `scale(1.25) rotate(-16deg) opacity 0` → `scale(1) rotate(-9deg)`, 280ms, delay 120ms, `cubic-bezier(.2,.9,.3,1.2)`. Với `prefers-reduced-motion`, bỏ cả hai hiệu ứng.
- **Dòng phụ `.station-tagline`** (câu văn italic phía trên phiếu): **bỏ hẳn**, vì phiếu đã có kicker.
- Áp dụng ngay cho mọi nơi đang dùng `QuestionPrompt` (Trạm 01 cả 4 game, mọi station). Kiểm tra ở Trạm 01 rằng phiếu không làm màn chơi phát sinh thanh cuộn.

## 2. Thẻ đáp án chung `.station-options` + `.station-clock-events` (mọi trạm)
Theo `.opt` trong mockup:
- `display:flex; align-items:center; gap:12px; padding:12px 14px; border:1px solid #d6ccb3; border-radius:10px; background:#fbf8f0; font:16px/1.4 Be Vietnam Pro` (mobile 15px). min-height 48px.
- Chữ cái A/B/C/D là **ô tròn 28px cùng dòng** (viền `#b9a46d`, 13px 600, màu `#6b5626`), không còn nằm riêng một dòng.
- Khi chọn: viền `#173527`, nền `#e7ecdf`, `box-shadow: inset 3px 0 0 #173527`, ô chữ cái nền `#173527` chữ `#f6f2ea`. Hover (desktop) đổi nền sang `#f1ead9`. Chuyển trạng thái 160ms.
- Xoá các rule cũ đang ép 12px: `experience-polish.css:62-63,243`.

## 3. Sảnh: áp dụng board 4:3 cho MỌI trạm
**Lỗi:** bố cục sảnh mới chỉ áp dụng cho Phòng Khánh Tiết. Trong `StationCheckpoint.tsx` có `style={reception ? undefined : { aspectRatio: … }}` và các rule CSS chỉ nhắm `.station-reception` (`experience-polish.css:272-277, 349-353`).
**Sửa:** bỏ hẳn inline `aspectRatio` và đổi selector `.station-reception` thành `.station-checkpoint` cho toàn bộ nhóm rule board/sảnh đó. Xoá `stations.css:4` (`object-fit:fill`) nếu còn. Sảnh Phòng Nội Các phải trông y hệt sảnh Phòng Khánh Tiết.

## 4. Màn chơi không cuộn + màn kết quả (như các trạm trước)
Màn chơi dùng `.pf-craft-layout.is-play` (desktop 2 cột, mobile hình `max-height: clamp(150px,34dvh,300px)`). Nút xác nhận nằm trong footer cố định. Không có thanh cuộn ở ≥360×640 và ≥1280×720.

### MG1 – Quan sát (đếm micro)
- `NumberCountInputGame`: thêm `pf-craft-layout is-play` cho `.station-count-layout`. Ảnh dùng `ZoomableStationImage` **compact** (bỏ `large`). Cột phải gồm phiếu câu hỏi và cụm `[−] số [+]` (số 40px Lora, nút 48px).
- **Khôi phục hiệu ứng đếm 1→10 ở màn kết quả:** `StationDiscovery.tsx` (case `number_count_input`) đang render ảnh mà KHÔNG có `<MicrophoneStudy solved/>`. Gắn lại làm children của `SafeStationImage`.
- Nâng cấp `MicrophoneStudy`:
  - Các số hiện **lần lượt** theo thứ tự 1→10. Mỗi số pop-in `scale(.4) opacity 0` → `scale(1.15)` → `scale(1)`, 260ms, delay `i * 130ms`. Mỗi số kèm vòng sáng vàng lan ra (`box-shadow 0 0 0 0 #f2c94c99` → `0 0 0 10px #f2c94c00`, 500ms).
  - Badge số: 26px, nền `#173527`, chữ `#f6e7b8`, viền 2px `#f2d38a`, Be Vietnam Pro 600 13px.
  - Góc dưới ảnh có bộ đếm "**1 … 10 micro**" chạy theo cùng nhịp (dùng `aria-live="polite"`, chỉ đọc kết quả cuối "10 micro").
  - Với `prefers-reduced-motion`: hiện đủ 10 số ngay, không animation.
  - Giữ nguyên toạ độ `points`.

### MG2 – Quy ước
- Bố cục `.station-choice-layout` cho cabinet: desktop 2 cột `minmax(0,.9fr) minmax(0,1.1fr)`, `OvalTable` `max-height: 30dvh` (mobile 24dvh), bên phải là phiếu câu hỏi và 4 thẻ đáp án kiểu mới (mục 2). Mobile: sơ đồ, rồi phiếu, rồi 4 thẻ 1 cột, gap 8px.
- Bỏ figcaption "SƠ ĐỒ BÀN HỌP" và chữ "DINH ĐỘC LẬP" trên sơ đồ ở màn chơi để tiết kiệm chiều cao.

### MG3 – Bố trí (lộ đáp án)
- `station-copy.ts` cabinet[2].title đang là "Bàn bầu dục 36 ghế." và làm lộ đáp án. Đổi thành `["Chiếc bàn bầu dục.", "The oval table."]`.
- `OvalTable` ở màn chơi: số ghế vẽ theo slider là đúng thiết kế, nhưng chữ giữa bàn phải là `"? ghế"` cho tới khi người chơi kéo slider lần đầu (không mặc định hiện số của bước 0 nếu đó là đáp án).
- **Rà soát chống lộ đáp án cho TẤT CẢ trạm:** đọc `station-copy.ts`, `pieceLabel` trong `lib/palace/stations/configs.ts`, `terminal-configs.ts`, `lib/palace/facade-content.ts`. Liệt kê mọi chuỗi hiển thị TRƯỚC khi trả lời mà chứa đáp án (số, tên, năm) và sửa phần copy hiển thị (không đổi `knowledgeCard`, vì thẻ này chỉ hiện sau khi giải). Ghi danh sách thay đổi vào báo cáo.
- Layout: desktop 2 cột (sơ đồ trái, phiếu + slider + mô tả bước bên phải), mobile sơ đồ ≤26dvh.

### MG4 – Thời khắc
- Đáp án dùng thẻ mới (mục 2), chữ 16px (mobile 15px).
- Desktop: đồng hồ 230px bên trái, 4 thẻ bên phải (như mockup). Mobile: đồng hồ 150px, nút 8h/10h/12h ngay dưới, rồi 4 thẻ. Toàn bộ vừa một màn hình.
- Bỏ khung nền `.station-clock-layout` (padding/viền thừa) để nhẹ như mockup.

## Nghiệm thu (bắt buộc)
1. `npm run lint` và `npm test` đều pass.
2. Chụp màn hình Playwright ở **360×640, 390×844, 768×1024, 1440×900** cho: sảnh Trạm 03, màn chơi + màn kết quả MG1–4 (MG1 chụp thêm 3 khung hình ở giây 0.3 / 0.8 / 1.6 để thấy số đếm dần), board hoàn thành. Lưu vào `.culture-hunt/preview/station-03/`. Chụp thêm phiếu câu hỏi ở Trạm 01 MG2 và Trạm 02 MG1 để kiểm tra phần dùng chung.
3. Mỗi màn chơi: `scrollHeight <= clientHeight` của `.pf-scroll-region` (in bảng, gồm cả Trạm 01 và 02 sau khi đổi phiếu).
4. So ảnh phiếu câu hỏi với `docs/codex-station-3-cabinet/options.png` (Phương án B): khớp màu, viền kép, góc, con dấu.
5. Báo cáo ngắn: file đã sửa, bảng scroll, danh sách chuỗi lộ đáp án đã sửa, đường dẫn ảnh, các điểm còn tồn đọng.
