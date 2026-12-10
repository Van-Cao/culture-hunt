# Codex: Hoàn thiện Trạm 01 – Mặt tiền Dinh (desktop + mobile)

## Quy tắc làm việc (tiết kiệm token)
- CHỈ đọc/sửa các file liệt kê bên dưới. Không quét toàn repo, không refactor ngoài phạm vi, không đổi logic chấm điểm/API/store.
- Không cần đọc docs Next.js: thay đổi chỉ là React component + CSS.
- Giữ nguyên song ngữ `t("vi","en")` cho mọi chuỗi mới.
- Component dùng chung (`PuzzleTile`, `FacadeRevealIntro`, `SheetMotion`, `ZoomableImage`) được sửa cho mọi trạm, nhưng KHÔNG đổi bố cục minigame của các trạm khác (Trạm 02+ sẽ sửa sau).
- Xong thì chạy `npm run lint` và `npm test`, rồi chụp màn hình kiểm tra (mục Nghiệm thu).

## File liên quan
- `components/palace/PalaceFrontCheckpoint.tsx`: shell của trạm, board 4 mảnh, điều hướng game.
- `components/palace/SheetMotion.tsx`: `hasSeenSheetIntro` / `rememberSheetIntro`.
- `components/palace/stations/StationCheckpoint.tsx`: chỉ sửa chỗ gọi 2 hàm intro.
- `components/palace/facade/PuzzleTile.tsx`, `FacadeRevealIntro.tsx`, `piece-one.css`, `palace-front.css`, `craft.css`.
- `components/palace/facade/ShadowmaticHanziGame.tsx`, `palace-geometry.ts` (chữ 興).
- `components/palace/facade/BambooLouverScaleGame.tsx`, `BambooSpecimen.tsx`.
- `components/palace/facade/HistoryTimelineSliderGame.tsx`, `NewspaperFillGame.tsx`, `DiscoveryNote.tsx`.
- `components/palace/ZoomableImage.tsx`, `zoomable-image.css`.
- `components/palace/stations/stations.css`: chỉ dòng 76, vị trí con dấu hoàn thành.

---

## 1. Hiệu ứng ảnh vỡ 4 mảnh: một lần cho mỗi lượt chơi
**Lỗi:** key intro là `culture-hunt:sheet-intro-seen:<checkpoint>` (toàn cục). Xem một lần là không bao giờ phát lại, kể cả khi bắt đầu lượt chơi mới.
**Sửa:**
- Đổi chữ ký thành `hasSeenSheetIntro(runId, checkpoint)` / `rememberSheetIntro(runId, checkpoint)`, key mới là `culture-hunt:sheet-intro-seen:${runId}:${checkpoint}`. Cập nhật cả 2 nơi gọi (`PalaceFrontCheckpoint`, `StationCheckpoint`).
- Hiệu ứng chỉ phát khi chưa xem trong lượt này VÀ trạm chưa có mảnh nào được mở (`revealed.length === 0`). Đã mở ≥1 mảnh thì không phát lại.
- Giữ nguyên nút "Bỏ qua hiệu ứng" và nhánh `prefers-reduced-motion`.

## 2. Ảnh hoàn thành: nguyên vẹn, không số, không đường cắt
**Lỗi (có ảnh chụp):** còn nhãn `01 ✓ … 04 ✓`; mép đường và bãi cỏ bị "gãy" ở giữa. Nguyên nhân là `.pf-tiles { gap:6px }` cộng với ảnh mỗi mảnh dùng `background-size:200% 200%` tính theo kích thước mảnh, trong khi ảnh nền dùng `object-fit:cover`. Ngoài ra con dấu "HOÀN THÀNH TRẠM" đè lên nút (i), và phía dưới khung ảnh có dải trống.
**Sửa:**
- `.pf-tiles` đặt `gap:0`. Mặt sau mỗi mảnh vẽ ảnh bằng một lớp con có kích thước bằng CẢ BOARD (`width:200%;height:200%`, `left:-100%*col`, `top:-100%*row`, `object-fit:cover`) để khớp từng pixel với ảnh nền. Đường phân mảnh khi đang chơi chỉ là `box-shadow: inset 0 0 0 1px #0006`, không dùng gap.
- Khi `complete && !flipping`: board thêm class `is-whole`. Lớp tiles mờ dần (`opacity 0`, 450ms ease-out), ẩn `.pf-tile-number`, `.pf-tile-front` và mọi viền. Một vệt sáng vàng lướt qua toàn ảnh một lần (tái dùng keyframe `pf-piece-shimmer`, 900ms). Tile vẫn là nút bấm trong suốt để xem lại, chỉ hiện outline 2px vàng khi hover/focus-visible.
- Con dấu hoàn thành chuyển sang **giữa cạnh dưới** ảnh (`bottom:16px; left:50%; translateX(-50%)`, mobile `bottom:10px`). Hiệu ứng đóng dấu: `scale(1.18) rotate(-8deg) opacity 0` → `scale(1) rotate(-4deg) opacity 1`, 320ms `cubic-bezier(.2,.9,.3,1.2)`. Không được che nút (i).
- `.pf-board-caption`: không render khi rỗng (chỉ render khi `showIntro`).

## 3. Khối CÂU HỎI nổi bật (lỗi lớn nhất: người chơi không tìm thấy câu hỏi)
**Lỗi:** `h3` lớn đang là câu văn bay bổng ("Nhẹ mắt. Nặng tay."), còn câu hỏi thật nằm trong `.pf-instruction` 16px màu `#596854`, trông như chú thích.
**Sửa:** tạo `components/palace/QuestionPrompt.tsx` + `question-prompt.css` (dùng chung, sau này các trạm khác sẽ dùng):
```tsx
<QuestionPrompt index={2} total={4} question="..." hint="(tuỳ chọn, 1 dòng hướng dẫn thao tác)" />
```
- Cấu trúc: eyebrow `CÂU HỎI 02/04` (12px mono, letter-spacing 1.5px, màu đồng `#8a6d2f`), rồi `<h3>` câu hỏi, rồi hint (14px, `#4d5a49`).
- Câu hỏi: `font: 600 clamp(19px, 1.2vw + 14px, 24px)/1.35 var(--font-editorial)`, màu `#18241d` (tương phản ≥ 7:1 trên nền), `text-wrap: balance`, tối đa 3 dòng.
- Khối: nền `#fffaf0`, `border-left: 4px solid #b8913f`, radius 10px, padding `14px 16px`, shadow `0 6px 18px -14px #1e2b2255`. Xuất hiện bằng fade + translateY(6px) trong 220ms; khi chuyển câu thì animate lại (dùng `key`).
- Câu văn bay bổng cũ: hạ thành dòng phụ italic 14px phía trên khối, hoặc bỏ nếu thiếu chỗ trên mobile.
- `aria-live="polite"` trên `h3` để screen reader đọc khi đổi bước.

Nội dung câu hỏi (vi / en):
1. Game 1: "Xoay các lớp bóng: hình hài nào của Dinh đang ẩn trong đó?" / "Rotate the shadows: which form of the Palace is hidden inside?"; hint: hướng dẫn kéo hiện có.
2. Game 2, bước 1: "Rèm 'đốt trúc' trên mặt tiền Dinh được làm từ vật liệu gì?" / "What are the façade's 'bamboo' screens made of?"
3. Game 2, bước 2: "Một cấu kiện rèm nặng khoảng bao nhiêu ký?" / "Roughly how much does one screen element weigh?"
4. Game 3: "Sắp xếp 4 dấu mốc theo thứ tự từ cũ đến mới." / "Order the four milestones from earliest to latest."
5. Game 4: giữ nội dung câu hỏi hiện có, chỉ bọc vào `QuestionPrompt`.

## 4. Bố cục "Một màn = một khung hình" + màn KẾT QUẢ riêng
Mỗi minigame có 2 trạng thái:
- **Màn chơi** (`!solved`): Hình → Câu hỏi → Đáp án. Nút xác nhận luôn nằm trong footer cố định (`SheetActions`). **Không được có thanh cuộn dọc** ở viewport ≥ 360×640 (mobile) và ≥ 1280×720 (desktop).
- **Màn kết quả** (`solved`): hình ở trạng thái đã giải + `DiscoveryNote` + nút "Lật mảnh ghép" trong footer. Được phép cuộn nhẹ. Chuyển sang màn này sau feedback đúng khoảng 600ms, hiệu ứng crossfade + translateX(16px) 260ms ease-out (`prefers-reduced-motion`: chỉ fade). Cuộn `.pf-scroll-region` về top khi đổi màn.

Khung layout dùng chung cho màn chơi (`.pf-craft-layout.is-play`):
- **Desktop ≥1024px:** 2 cột `minmax(0,1.1fr) minmax(320px,1fr)`, gap 32px, `align-items:center`. Hình có `max-height: calc(100% - 8px)` và `object-fit: contain` trong cột trái; cột phải gồm QuestionPrompt + đáp án.
- **Mobile <1024px:** grid 1 cột `grid-template-rows: auto auto 1fr`. Hình có `max-height: clamp(150px, 34dvh, 300px)`, căn giữa. Khoảng cách theo thang 8pt (8/12/16). Tôn trọng `env(safe-area-inset-bottom)` ở footer.
- Mọi vùng chạm ≥ 44×44px. Chỉ animate `transform`/`opacity`. Thời lượng 180–320ms.

### Game 1 – Chiếu ảnh di sản
- Màn chơi: stage SVG (mobile `max-height: 34dvh`), QuestionPrompt, trackball + 2 hàng trục X/Y nằm ngang cạnh nhau, meter hội tụ 1 dòng. Mobile: trackball 104px.
- **Chữ 興 thiếu nét** (`palace-geometry.ts`, phần tử cuối `characterStrokes`): hiện chỉ có khung giữa, hai khối bên, nét ngang và hai chân, thiếu bộ **同** ở giữa (khung 冂 bao ngoài, một nét ngang ngắn phía trên, rồi 口 bên trong) và phần đầu của 臼 hai bên. Bổ sung các nét đó, bám theo kiến trúc (mái hiên sảnh `y≈280`, hai cột `x≈359/432`, ban công `y≈279`). Đối chiếu với `/images/palace-front/hanzi-reference.jpg` và chụp màn hình kiểm tra cho tới khi đọc ra rõ ràng là 興. Thứ tự nét: từ trên xuống, từ trái sang, `delay i*0.04s` như hiện tại.
- Màn kết quả: scene sáng + 6 nút chữ (lưới 3×2 trên mobile, 6×1 trên desktop) + mô tả 1 dòng + DiscoveryNote.

### Game 2 – Rèm đốt trúc
- Bỏ ép 1 cột (`craft.css:42` `.pf-scale-game.pf-craft-layout`), dùng layout chung ở trên.
- `BambooSpecimen` dùng `ZoomableImage` ở **chế độ compact** (xem mục 5): không có toolbar inline.
- Bước 1: QuestionPrompt + 4 vật liệu dạng **lưới 2×2** (mỗi ô: swatch + tên, min-height 56px). Sai thì rung ngang 240ms + feedback hiện tại.
- Bước 2: QuestionPrompt, rồi số kg lớn, rồi `[−] thước [+]`. Hàng xe máy: desktop hiển thị đủ; mobile gộp thành 1 dòng `≈ 4 xe máy 🏍` (icon nhỏ + số).
- Màn kết quả: specimen ở 400 kg + DiscoveryNote.

### Game 3 – Dòng thời gian
- Màn chơi mobile: ảnh Norodom thành **dải banner** `height: clamp(96px, 18dvh, 170px); object-fit: cover`, ẩn đoạn `<p>` mô tả và `<h3>` của figcaption (chỉ giữ eyebrow). Bốn thẻ min-height 52px, gap 8px. Ẩn nút ↑↓ dưới 1024px (vẫn còn chạm 2 thẻ để đổi chỗ và kéo thả). Desktop giữ nút ↑↓ cho bàn phím.
- Màn kết quả: `ThenNowComparison` + 2 thẻ Xưa/Nay (desktop đặt cạnh nhau, mobile xếp chồng) + DiscoveryNote.

### Game 4 – Bản tin
- Người chơi đánh giá ổn: CHỈ bọc câu hỏi vào QuestionPrompt và chuyển phần kiến thức sang màn kết quả. Không đổi bố cục.

## 5. ZoomableImage: thanh zoom không được trôi theo khi cuộn
- Bỏ `position: sticky` của `.observation-image > .zoom-image-toolbar` (`zoomable-image.css:17`).
- Thêm prop `compact?: boolean`: không render toolbar inline, chỉ một nút tròn 40px ở góc trên phải ảnh (icon `Maximize2`, nền `#fffaf0e6`, blur 6px) để mở dialog zoom toàn màn hình hiện có (dialog giữ toolbar đầy đủ). Double-tap / pinch trong ảnh inline vẫn hoạt động.
- Mặc định `compact=false` để không ảnh hưởng các trạm khác.

## Nghiệm thu (bắt buộc)
1. `npm run lint` và `npm test` đều pass. Cập nhật test nếu chữ ký `hasSeenSheetIntro` thay đổi.
2. Chụp màn hình bằng Playwright ở **360×640, 390×844, 768×1024, 1440×900** cho: board lúc bắt đầu (có intro), màn chơi của mỗi game 1–4, màn kết quả game 1 (chữ 興), board hoàn thành. Lưu vào `.culture-hunt/preview/station-01/`.
3. Với từng ảnh màn chơi: `scrollHeight <= clientHeight` của `.pf-scroll-region`. In bảng kết quả ra.
4. Board hoàn thành: không còn chữ `01–04`, không có đường lệch, con dấu không chồng lên nút (i). Kiểm tra bằng `getBoundingClientRect` không giao nhau.
5. Intro: lượt mới thì phát 1 lần; mở lại trạm trong cùng lượt thì không phát; đã có ≥1 mảnh mở thì không phát.
6. Mở nhanh Trạm 02 để chắc rằng PuzzleTile, con dấu và intro mới không làm vỡ giao diện ở đó.
7. Báo cáo ngắn gọn: file đã sửa, bảng scroll, đường dẫn ảnh chụp, các điểm còn tồn đọng (nếu có).
