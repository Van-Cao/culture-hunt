# Codex: Hoàn thiện Trạm 04 – Trực Thăng Trên Mái

## Quy tắc làm việc (tiết kiệm token)
- CHỈ đọc/sửa các file liệt kê bên dưới. Không quét repo, không đổi logic chấm điểm/answers/API.
- Tái dùng những gì đã có: `QuestionPrompt` (phiếu lưu trữ), thẻ đáp án `.station-options`/`.opt` kiểu mới, `.pf-craft-layout.is-play` / `.is-result`, `ZoomableImage compact`, cách tile vẽ ảnh khớp pixel (như `PuzzleTile`). KHÔNG viết lại.
- Giữ song ngữ `t("vi","en")`. Không đổi Trạm 01–03.
- Xong thì chạy `npm run lint` và `npm test`, rồi chụp màn hình kiểm tra (mục Nghiệm thu).

## File liên quan
- `components/palace/stations/TerminalGames.tsx`: `SlidingPuzzleGame`, `TimingPointerStopGame`, `OrderedCardFlipGame`, `AircraftJigsawQuizGame`.
- `components/palace/stations/terminal.css`, `experience-polish.css` (các dòng 50–83, 154–157, 229–230 liên quan `terminal-*`).
- `components/palace/stations/station-copy.ts` (khối `rooftop`), `StationDiscovery.tsx`.
- `lib/palace/stations/terminal-configs.ts`: CHỈ đổi `speedMsPerStep`.

## Nguyên tắc chung cho cả 4 game
- Thứ tự luôn là: **Phiếu câu hỏi (trên cùng) → Vùng chơi → Thao tác/đáp án**. Không đặt đáp án trong footer cố định khi chưa thể trả lời.
- Màn chơi KHÔNG có thanh cuộn ở 360×640, 390×844, 768×1024, 1280×720, 1440×900. Kích thước vùng chơi phải tính theo **chiều cao** khả dụng, không chỉ chiều rộng. Gợi ý: `--play-h: calc(100dvh - <header+progress+title+phiếu+footer>)`, đo thực tế rồi đặt `max-height`/`width: min(100%, var(--play-h))`.
- Desktop ≥1024px: 2 cột (vùng chơi trái, thao tác phải). Mobile: 1 cột.
- Với từng game, sau khi sửa phải đối chiếu ảnh chụp ở cả 5 kích thước trên, và chỉnh tới khi vừa khung.

---

## MG1 – Chân dung (sliding puzzle 3×3): hình quá to
**Lỗi:** `experience-polish.css:56` đặt `.terminal-sliding { width:min(100%,560px) }`, nên bảng to hơn khung hình. Ghi chú bên phải lại có h4 32px, đoạn mô tả dài và `<details>` ảnh gợi ý, làm tăng chiều cao.
**Sửa:**
- Bảng: `width: min(100%, var(--play-h), 440px)` trên desktop; mobile `min(100%, calc(var(--play-h) - 8px), 340px)`. Giữ `aspect-ratio:1`, gap 3px.
- Cột phải: phiếu câu hỏi, rồi một dòng đếm bước, rồi ảnh gợi ý dạng **thumbnail 72px luôn hiển thị** (chạm vào thì mở ZoomableImage dialog; bỏ `<details>`), rồi 2 nút text "Xếp lại" và "Hoàn thành nhanh" trên cùng một hàng. Bỏ h4 "Một chân dung còn ẩn." và đoạn hướng dẫn trùng với phiếu câu hỏi.
- Mobile: bảng ở trên, thumbnail + 2 nút xếp một hàng ngang ở dưới.
- Ô trượt: chuyển động `layout` 180ms giữ nguyên. Thêm hover nâng nhẹ `translateY(-2px)` cho ô có thể trượt (desktop).

## MG2 – Số bom (timing pointer): con trỏ quá nhanh, bấm dừng có độ trễ
**Lỗi:**
1. `speedMsPerStep: 260`: con trỏ chạy liên tục, nên vị trí thấy trên màn hình và ô được làm tròn (`Math.round`) dễ lệch nhau.
2. Dừng bằng `onClick` của nút trong footer (cách xa thanh số, cộng độ trễ của click trên mobile). Lúc bấm, con trỏ vẫn chạy thêm một khung hình rồi mới snap, nên người chơi thấy nó "nhảy" sang ô khác.

**Sửa:**
- Đổi `speedMsPerStep` thành **700**.
- Con trỏ di chuyển **theo từng ô**: dừng ở mỗi ô khoảng 520ms, rồi nhảy sang ô kế bên trong 180ms (ease-out), qua lại 1→6→1. Ô đang được trỏ **luôn được tô sáng** trong lúc chạy (nền `#365b48`, chữ trắng), để người chơi thấy rõ mình sẽ chốt ô nào.
- Chốt bằng `onPointerDown` (không dùng click). Ngay khi chạm: dừng rAF, đóng băng con trỏ, **lấy đúng ô đang tô sáng** (không làm tròn theo vị trí nội suy), rồi mới gọi `onComplete`.
- Cho phép chốt bằng cách chạm **bất kỳ đâu trên bảng số** (vùng `.terminal-console`), phím Space hoặc Enter, và nút "Chốt mục tiêu". Có dòng hint nhỏ: "Chạm bảng số hoặc nhấn Space để chốt".
- Phản hồi khi chốt: ô được chốt "đóng dấu" (`scale 1.12` → `1`, 200ms, viền vàng `#e2b54d`), kèm rung nhẹ `navigator.vibrate?.(30)`.
- Copy câu hỏi đã được sửa sẵn (đáp án 2 = số bom định ném VÀO DINH). KHÔNG sửa lại `station-copy.ts` rooftop[1] và `question` của `st-m2-timing-pointer`.
- Bố cục: bỏ khung nền `.terminal-console` dày (padding 42px). Thanh số rộng tối đa 560px, mỗi ô cao 64px (mobile 56px), số 32px.

## MG3 – Dòng thời gian (lật 6 thẻ): thiết kế lại
**Lỗi:** thẻ đã lật nhồi ảnh (cao 65px) + ngày + tiêu đề + mô tả bị cắt `…` (`experience-polish.css:75` line-clamp 2), và không có chỗ nào để đọc đầy đủ. Ảnh bị che nhiều, chữ thì không đủ.

**Thiết kế mới: "thẻ ảnh + ngăn đọc thêm":**
- **Lưới thẻ:** desktop 3×2, mobile 2×3. Thẻ có `aspect-ratio: 4/3`, chiều cao cả lưới ≤ `var(--play-h)`.
- **Mặt úp:** nền xanh rêu có hoa văn chéo như hiện tại, con dấu "CH" và mốc năm (Lora 20px, màu `#e3d59d`). Hover/focus: viền trong sáng lên.
- **Lật thẻ:** xoay 3D `rotateY` 420ms (như PuzzleTile, `backface-visibility:hidden`).
- **Mặt ngửa = ẢNH TRÀN THẺ** (`object-fit:cover`) và KHÔNG có đoạn mô tả. Chỉ có một dải gradient dưới đáy (`linear-gradient(transparent, #0f1f17e6)`) chứa:
  - badge số thứ tự tròn 22px (nền `#e2b54d`, chữ `#173527`) + mốc thời gian (12px, `#f3e6bf`),
  - tiêu đề 1 dòng (14px 600, trắng, `text-overflow: ellipsis` chỉ khi thực sự quá dài).
- **Đọc thêm:** thẻ đã mở có icon nhỏ `BookOpen` 16px ở góc trên phải ("Đọc thêm"). Chạm vào thẻ đã mở thì mở **ngăn đọc thêm**:
  - Desktop: panel trượt từ phải (`width: 380px`) **bên trong dialog**. Mobile: bottom sheet cao 70dvh, có thanh kéo, vuốt xuống hoặc chạm nền để đóng.
  - Nội dung gồm ảnh lớn (tỉ lệ 16/10), mốc thời gian, tiêu đề (Lora 22px), mô tả **đầy đủ** (16px/1.65), và nút "‹ Mốc trước / Mốc sau ›" (chỉ giữa các thẻ đã mở).
  - Focus trap, `Esc` để đóng, trả focus về thẻ.
  - Trong lúc đang chơi, mở ngăn đọc thêm KHÔNG làm reset tiến trình và không tính là lật sai.
- **Lật sai thứ tự:** thẻ sai rung ngang 300ms + viền đỏ `#b0452f`, sau `wrongRevealDelayMs` thì tất cả các thẻ úp lại **lần lượt** (stagger 60ms), không úp đồng loạt.
- **Thanh tiến độ** phía trên lưới: 6 chấm nối nhau "1 — 2 — 3 — 4 — 5 — 6". Chấm đã mở tô vàng. Thay cho dòng text `1 → 2 → …`.
- **Màn kết quả:** hiện **dòng thời gian dọc** gồm 6 mốc (thumbnail 64px, mốc thời gian, tiêu đề, mô tả đầy đủ), nối bằng đường kẻ vàng. Đây là phần "đọc thêm" hoàn chỉnh, sau đó tới thẻ kiến thức và nút Lật mảnh. Xoá các rule `.is-solved .terminal-card …` (`experience-polish.css:154-157`) và line-clamp (`75, 230`).

## MG4 – Nhận diện (ghép 4 mảnh + chọn loại máy bay)
**Lỗi:** bảng ghép `width:min(100%,620px)` tràn màn hình. Ảnh mảnh bị kéo giãn (`experience-polish.css:83` dùng `width:130%; object-fit:fill`). Đáp án nằm trong footer cố định (`SheetActions`) và bị khoá cho tới khi ghép xong, chiếm chỗ vô ích. Ghi chú/câu hỏi bị đẩy xuống dưới trên mobile.

**Sửa: chia 2 pha trong cùng màn hình:**
- **Pha 1 – Ghép:** phiếu câu hỏi ở trên cùng, với câu hỏi `"Ghép bốn mảnh ảnh để lộ ra hiện vật."` / `"Assemble the four tiles to reveal the object."`. Bảng ghép **căn giữa**, `width: min(100%, calc(var(--play-h) * 1.106), 520px)`. Không hiện đáp án, không có footer. Dưới bảng là 1 dòng hint "Chạm hai mảnh để đổi chỗ".
- **Ảnh mảnh:** bỏ hack `130%/fill`. Mỗi mảnh vẽ ảnh kích thước bằng cả bảng (`200%×200%`, `object-fit:cover`, offset theo cột/hàng) để khớp pixel, như cách đã làm cho PuzzleTile. Mảnh được chọn: nâng `scale(1.03)` + viền vàng. Đổi chỗ có animation `layout` 220ms.
- **Chuyển pha (khi ghép đúng):** đường ghép mờ đi, vệt sáng lướt qua ảnh 700ms. Sau đó:
  - Desktop: bảng thu nhỏ và trượt sang trái (`layout` animation 360ms), **4 đáp án trượt vào từ bên phải**, stagger 60ms.
  - Mobile: bảng thu còn khoảng 30dvh, 4 đáp án hiện bên dưới dạng **lưới 2×2**.
  - Phiếu câu hỏi đổi nội dung thành câu hỏi gốc của config: `"Chiếc máy bay trên sân thượng Dinh thuộc loại nào?"` / `"Which aircraft is displayed on the Palace rooftop?"`, kèm hiệu ứng con dấu đóng lại.
- Đáp án dùng thẻ `.opt` mới (chữ cái tròn cùng dòng, 16px). Chọn là gửi luôn (giữ logic `onComplete(\`j ${moves} ${i}\`)`). Bỏ `SheetActions` của game này.
- Bỏ aside "02 / BƯỚC TIẾP THEO" cùng h4/p cũ.
- `station-copy.ts` rooftop[3].prompt: dùng câu hỏi pha 1 ở trên. QuestionPrompt nhận câu hỏi theo pha (truyền prop từ game lên, hoặc game tự render QuestionPrompt và `StationCheckpoint` bỏ qua phiếu chung cho type `aircraft_jigsaw_quiz`; chọn cách gọn hơn).

## Nghiệm thu (bắt buộc)
1. `npm run lint` và `npm test` đều pass.
2. Chụp Playwright ở **360×640, 390×844, 768×1024, 1280×720, 1440×900** cho màn chơi MG1–4 (MG3 chụp thêm ngăn đọc thêm đang mở; MG4 chụp cả pha 1 và pha 2), màn kết quả MG3 (timeline dọc). Lưu vào `.culture-hunt/preview/station-04/`.
3. Bảng `scrollHeight <= clientHeight` của `.pf-scroll-region` cho mọi màn chơi ở cả 5 kích thước. Ghi rõ kích thước nào phải chỉnh và chỉnh thế nào.
4. MG2: viết test hoặc script Playwright: bấm chốt khi ô N đang tô sáng thì giá trị gửi đi phải đúng bằng N (chạy 20 lần ngẫu nhiên, 0 sai lệch).
5. MG4: ảnh sau khi ghép đúng không bị méo (so tỉ lệ với ảnh gốc).
6. Báo cáo ngắn: file đã sửa, bảng scroll, đường dẫn ảnh, các điểm còn tồn đọng.
