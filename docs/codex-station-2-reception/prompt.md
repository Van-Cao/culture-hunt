# Codex: Hoàn thiện Trạm 02 – Phòng Khánh Tiết + bỏ nút (i) toàn app

## Quy tắc làm việc (tiết kiệm token)
- CHỈ đọc/sửa các file liệt kê bên dưới. Không quét repo, không đổi logic chấm điểm/API/store/config đáp án.
- Tái dùng những gì đã làm ở Trạm 01: `components/palace/QuestionPrompt.tsx`, `ZoomableImage` prop `compact`, layout `.pf-craft-layout.is-play` / `.is-result` trong `facade/craft.css`, board 4:3 + tile khớp pixel của `PalaceFrontCheckpoint`. KHÔNG viết lại thứ đã có.
- Giữ song ngữ `t("vi","en")`. Không đổi bố cục của Trạm 01 và Phòng Nội các (`cabinet`), ngoại trừ phần dùng chung ở mục 1–2.
- Xong thì chạy `npm run lint` và `npm test`, rồi chụp màn hình kiểm tra (mục Nghiệm thu).

## File liên quan
- `components/palace/stations/StationCheckpoint.tsx`: board, khung câu hỏi chung, màn kết quả.
- `components/palace/stations/station-copy.ts`: tiêu đề + câu hỏi hiển thị.
- `components/palace/stations/ChoiceWithVisualGame.tsx`, `StationVisuals.tsx` (`HallPlan`).
- `components/palace/stations/RulerSliderGame.tsx`, `RebusWordInputGame.tsx`, `SafeStationImage.tsx`, `ImageHotspotGame.tsx`.
- `components/palace/stations/stations.css`, `experience-polish.css`, `components/palace/image-frame.css`.
- `lib/palace/stations/configs.ts` (chỉ đường dẫn ảnh chùm nho), `content/palace/stations/assets.json`.
- Danh sách file đang render `<SourceInfo`: xem mục 2.

---

## 1. Câu hỏi nổi bật cho MỌI minigame của các trạm (khung chung)
**Lỗi:** `StationCheckpoint` render `<h3>{copy.title}</h3>` cỡ 32px (câu văn bay bổng) và câu hỏi thật nằm trong `<p className="station-prompt">` cỡ 16px màu muted, nên người chơi không thấy câu hỏi.
**Sửa:**
- Trong `.pf-game-view`, thay cặp `h3` + `p.station-prompt` bằng `<QuestionPrompt index={active+1} total={4} question={copy.prompt[lang]} />`. Câu văn bay bổng `copy.title` hạ thành dòng phụ italic 14px (`.station-tagline`, màu `#5d6a58`) phía trên QuestionPrompt; mobile <1024px thì ẩn dòng này.
- Xoá/ghi đè các rule cũ: `stations.css:10,115,149,180` và `experience-polish.css:10,11,234,235`.
- Chỉ hiện QuestionPrompt khi `!solved`. Khi đã giải thì là màn kết quả (mục 4).
- Áp dụng cho cả `reception` và `cabinet`, vì đây là khung chung. Chỉ đổi phần câu hỏi, không đổi bố cục game của cabinet.

## 2. Bỏ hoàn toàn nút (i) `SourceInfo` khỏi giao diện chơi
Người chơi không cần xem nguồn khi đang chơi. Nguồn ảnh đã có trong Hồ sơ (`SourceDirectory` ở `components/UI/ExplorerProfile.tsx`, GIỮ NGUYÊN).
- Xoá mọi `<SourceInfo …/>` và import thừa trong: `CheckpointStory.tsx`, `LearningPhoto.tsx`, `PalaceCapture.tsx` (3 chỗ), `PalaceFrontCheckpoint.tsx`, `PalaceLearningQuiz.tsx`, `PalaceMap.tsx`, `facade/HistoryTimelineSliderGame.tsx` (3), `facade/NewspaperFillGame.tsx`, `facade/ShadowmaticHanziGame.tsx`, `stations/ImageHotspotGame.tsx` (2), `stations/SafeStationImage.tsx` (2, gồm cả prop `source`), `stations/StationCheckpoint.tsx`, `stations/StationVisuals.tsx` (2), `stations/TerminalGames.tsx`.
- Giữ file `SourceInfo.tsx` vì vẫn export `SourceDirectory`. Xoá CSS chỉ phục vụ nút (i) nếu không còn ai dùng (`source-info.css`: chỉ xoá phần nút, giữ phần directory).
- Kiểm tra lại: `grep -rn "<SourceInfo" components` chỉ được ra 0 kết quả.

## 3. Sảnh trạm: đẹp và đầy như Trạm 01
**Lỗi:** board dùng `aspectRatio` theo ảnh panorama (ngang dài) nên khung nhỏ và thấp. Ảnh `object-fit:fill` bị kéo giãn (`stations.css:4`). Nội dung dồn lên trên, phía dưới trống khoảng 1/3.
**Sửa:**
- Bỏ inline `style={{ aspectRatio: … }}` trên `.station-board`. Dùng cùng CSS board của Trạm 01: `aspect-ratio:4/3`, ảnh `object-fit:cover`, cùng cách tile vẽ ảnh khớp pixel, cùng hiệu ứng "ảnh nguyên vẹn + con dấu dưới-giữa" khi hoàn thành.
- `.pf-board-layout` của station dùng y hệt Trạm 01: grid `minmax(0,.82fr) minmax(0,1.18fr)`, `align-items:center`, `min-height:100%` trong `.pf-scroll-region` để cả khối căn giữa theo chiều dọc, không còn dải trống phía dưới.
- Mobile <1024px: ảnh lên trên, danh sách 4 mảnh xuống dưới (như Trạm 01).
- So sánh ảnh chụp sảnh Trạm 02 với sảnh Trạm 01 ở 1440×900: hai sảnh phải nhìn cùng một hệ thiết kế.

## 4. Màn chơi không cuộn + màn kết quả riêng (giống Trạm 01)
- Màn chơi (`!solved`): Hình → QuestionPrompt → Đáp án. Nút xác nhận nằm trong footer cố định. Không có thanh cuộn ở ≥360×640 và ≥1280×720. Dùng lại `.pf-craft-layout.is-play` (desktop 2 cột, mobile hình `max-height: clamp(150px,34dvh,300px)`).
- Màn kết quả (`solved`): `.station-result` (StationDiscovery + thẻ kiến thức + nút Lật mảnh) hiện ra sau feedback đúng khoảng 600ms, crossfade + translateX(16px) 260ms, cuộn `.pf-scroll-region` về top.

### MG1 – Vị trí: dùng ảnh minh họa có sẵn thay cho sơ đồ SVG
Hai file ảnh đã có trong `configs.ts` (`assets.initialImage` / `assets.successImage`) nhưng chưa được dùng: `/images/stations/phong-khanh-tiet/m1-sanh-chinh.png` (sảnh, cầu thang thảm đỏ, cửa hai bên) và `m1-sanh-chinh-answer.png` (thêm mũi tên chỉ ra sau cầu thang).
- Trong `ChoiceWithVisualGame`, nhánh `pkt-`: thay `<HallPlan>` bằng ảnh (dùng `SafeStationImage` và truyền `sizes="(max-width:1023px) 92vw, 560px"` để Next tối ưu, vì file PNG nặng khoảng 2MB). `!solved` thì hiện `initialImage`, `solved` thì crossfade 400ms sang `successImage`.
- Trả lời sai: thêm lớp tô sáng vùng cầu thang (`position:absolute; left:24%; top:43%; width:52%; height:54%`, viền 3px `#e2b54d`, nền `#e2b54d22`, radius 12px, nhấp nháy 2 lần trong 1.2s). Hiệu chỉnh toạ độ theo ảnh chụp thực tế.
- Trả lời đúng: thêm nhãn pill "Phòng Khánh Tiết ↑" (`#18241d` trên `#fffaf0`, 14px, shadow nhẹ) đặt gần đầu mũi tên, phía sau cầu thang.
- 4 đáp án: lưới 2×2 trên mobile, 1 cột 4 hàng ở cột phải trên desktop. Mỗi ô min-height 56px.
- Xoá `HallPlan` nếu không còn được dùng. Giữ `OvalTable` cho cabinet.

### MG2 – Sức chứa
- Bỏ ép 1 cột (`experience-polish.css:30`, `stations.css:124,145,147`). Dùng `.pf-craft-layout.is-play`: ảnh bên trái, QuestionPrompt + số khách + thước + nút ± bên phải. Mobile: ảnh ≤34dvh ở trên, phần điều khiển ở dưới.
- `ZoomableStationImage` cho ảnh này dùng `compact` (chỉ còn nút phóng to ở góc).
- Bỏ nhãn "HỒ SƠ KHÔNG GIAN / 02", "THỬ ƯỚC LƯỢNG" và figcaption trên mobile để tiết kiệm chiều cao.

### MG3 – Đuôi hình bắt chữ
- **Chùm nho lỗi lá:** file `m3-chum-nho.png` có lá bên phải chưa khép kín. Vẽ mới `public/images/stations/phong-khanh-tiet/m3-chum-nho.svg` (viewBox 400×390), cùng phong cách phẳng với `m3-den.png`: nền `#f3eee0` bo góc 24, nho tím `#6b3f6e`, viền `#4a2a4c` 5px, highlight `#b98bb8`, lá xanh `#4f6b3f` viền `#2f4a2a`. **Hai lá đều là path khép kín**, cuống nối liền chùm. Cập nhật đường dẫn trong `configs.ts` và thêm entry vào `assets.json` (width 400, height 390). Xoá file PNG cũ.
- **Bỏ filter làm xám:** xoá `filter: grayscale(1) sepia(.82) saturate(.68)` ở `image-frame.css:53` (`.rebus-clue-image > img`) để đèn và nho giữ màu gốc.
- **Chữ gợi ý:** `RebusWordInputGame.tsx:27` đổi legend thành `t("Nhập tên hiện vật", "Enter the object’s name")`. Không còn "(có dấu hoặc không dấu)". Vẫn chấp nhận cả có dấu và không dấu như hiện tại.
- Bố cục: 2 hình gợi ý cạnh nhau, mỗi hình tối đa 140px (mobile 112px), dấu "+" ở giữa. Rồi QuestionPrompt, rồi các ô chữ (ô 44×52px, gap 6px, giữa 2 từ cách 16px). Tất cả trong một màn hình.

### MG4 – Bức tranh
- Chỉ áp dụng mục 1 (QuestionPrompt) và mục 4 (màn kết quả). Không đổi bố cục hotspot.

## Nghiệm thu (bắt buộc)
1. `npm run lint` và `npm test` đều pass. Cập nhật test liên quan đến `SourceInfo`, `HallPlan` hoặc đường dẫn ảnh nho nếu có.
2. Chụp màn hình bằng Playwright ở **360×640, 390×844, 768×1024, 1440×900** cho: sảnh Trạm 02, màn chơi + màn kết quả của MG1–4 (MG1 chụp cả trạng thái sai có tô sáng cầu thang), board hoàn thành. Lưu vào `.culture-hunt/preview/station-02/`. Chụp thêm sảnh Trạm 01 ở 1440×900 để đối chiếu.
3. Mỗi màn chơi: `scrollHeight <= clientHeight` của `.pf-scroll-region`. In bảng kết quả ra.
4. `grep -rn "<SourceInfo" components` cho 0 kết quả. Hồ sơ vẫn hiện danh sách nguồn ảnh.
5. Ảnh nho: hai lá liền nét, có màu. Đèn và nho không còn bị xám.
6. Mở nhanh Trạm 01 và Phòng Nội các để chắc không bị vỡ giao diện.
7. Báo cáo ngắn: file đã sửa, bảng scroll, đường dẫn ảnh chụp, các điểm còn tồn đọng.
