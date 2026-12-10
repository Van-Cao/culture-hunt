# CODEX IMPLEMENTATION PROMPT — CULTURE HUNT (TRẠM 4: TRỰC THĂNG TRÊN MÁI & TRẠM 5: THÔNG TIN DƯỚI HẦM)

## 1. Vai trò & Mục tiêu
Bạn là Senior Frontend / Fullstack Engineer (Next.js, TypeScript, Tailwind CSS) phụ trách hoàn thiện **Trạm 4 (Trực Thăng Trên Mái / Sân Thượng)** và **Trạm 5 (Thông Tin Dưới Hầm / Tầng Hầm)** cho dự án **Culture Hunt (Dinh Độc Lập)**.

**LƯU Ý QUAN TRỌNG:**
- **KHÔNG phát triển tính năng âm thanh (Audio / TTS / Web Audio)** ở giai đoạn này (`audioEnabled: false`).
- Ở màn hình hoàn thành trạm: chỉ hiển thị nút **"Đọc câu chuyện"** (mở modal/panel đọc `storyParagraphs`) và **"Tiếp tục"**.
- Ở minigame Mã Morse (Trạm 5 – Mảnh 3): hiển thị tín hiệu **trực quan bằng chấm-gạch + đèn LED nhấp nháy**, không cần phát âm thanh.

Gói tài nguyên đi kèm thư mục này gồm:
- `01_questions_san_thuong_truc_thang.json` — Dữ liệu câu hỏi Trạm 4
- `02_questions_tang_ham_thong_tin.json` — Dữ liệu câu hỏi Trạm 5
- `assets/stations/san-thuong/` — 6 ảnh tư liệu thật đã tách từ PDF cho Trạm 4

---

## 2. Bước bắt buộc TRƯỚC KHI CODE
1. **Copy toàn bộ ảnh thật của Trạm 4 vào `public/`:**
   - Copy `assets/stations/san-thuong/*` → `public/images/stations/san-thuong/`
2. **Inspect cấu trúc mã nguồn hiện tại của các trạm trước (Mặt Tiền Dinh, Phòng Khánh Tiết, Phòng Nội Các):**
   - Kế thừa đúng `StationShell`, Hub 4 mảnh ghép (2x2), modal check-in ảnh (Camera / Tải ảnh lên / Dùng ảnh mẫu Demo), component `<SafeStationImage />`, quản lý 150 XP (idempotent) và lưu tiến độ từng mảnh.
   - Đảm bảo `stationId` khớp với bản đồ Dinh Độc Lập, và không lặp lại Onboarding Spotlight.

---

## 3. Đặc tả Component cho Trạm 4: Trực Thăng Trên Mái (`01_questions_san_thuong_truc_thang.json`)

**Ảnh toàn cảnh trạm (`card-3-1966-rooftop-panorama.png`):**
![Toàn cảnh sân thượng Dinh Độc Lập](./assets/stations/san-thuong/card-3-1966-rooftop-panorama.png)

### ST — Mảnh 1 (`SlidingPuzzleGame`): Xếp hình chân dung Nguyễn Thành Trung
- Lưới **3×3** (8 ô trượt + 1 ô trống), xáo trộn bằng thuật toán đảm bảo luôn giải được (`shuffleMoves: 15` bước di chuyển hợp lệ từ trạng thái đích).
- Có nút xem ảnh gợi ý nhỏ ở góc và nút **"Hoàn thành nhanh (Demo)"** nhỏ/mờ để tiện thuyết trình.
- Dùng `<SafeStationImage />` cho `m1-nguyen-thanh-trung.jpg` (nếu chưa có ảnh thật thì vẫn render được 8 ô đánh số 1–8 trên nền di sản để chơi bình thường).

### ST — Mảnh 2 (`TimingPointerStopGame`): Con trỏ chạy qua chạy lại (Đáp án: `2`)
- Hiển thị dãy số `[1, 2, 3, 4, 5, 6]` nằm ngang với 1 mũi tên/khung nhắm cố định ở giữa (hoặc con trỏ chạy qua lại giữa các số).
- Tốc độ vừa phải (`260ms/bước`), người chơi bấm nút **"DỪNG LẠI"** khi con trỏ chỉ đúng số `2`.
- Nếu dừng sai: hiện gợi ý sai + nút thử lại ngay lập tức.

### ST — Mảnh 3 (`OrderedCardFlipGame`): Lật 6 thẻ theo đúng thứ tự `1 → 6`
- 6 thẻ úp được xáo trộn vị trí ngẫu nhiên (lưới 2×3 trên mobile, 3×2 trên desktop).
- Luật chơi:
  - Phải lật đúng thứ tự `1 → 2 → 3 → 4 → 5 → 6`.
  - Mỗi khi lật đúng thẻ tiếp theo: thẻ giữ nguyên trạng thái mở, hiển thị **mốc thời gian + ảnh tư liệu + mô tả ngắn** của thẻ đó.
  - Nếu lật sai thứ tự: giữ thẻ vừa lật hiện trong **800ms** để người chơi kịp nhớ vị trí, sau đó úp lại toàn bộ thẻ và reset về bước 1.
- Hiển thị thanh tiến độ nhỏ `Đã mở: x/6` ở trên cùng.

**6 ảnh tư liệu thật cho 6 thẻ:**
| Thẻ 1 (`1959`) | Thẻ 2 (`1962`) | Thẻ 3 (`1966-1975`) |
| :---: | :---: | :---: |
| ![1959 Bell UH-1](./assets/stations/san-thuong/card-1-1959-uh1.png) | ![1962 UH-1 tại Việt Nam](./assets/stations/san-thuong/card-2-1962-vietnam.png) | ![1966-1975 Nóc Dinh](./assets/stations/san-thuong/card-3-1966-rooftop-panorama.png) |
| **Thẻ 4 (`08/04/1975`)** | **Thẻ 5 (`30/04/1975`)** | **Thẻ 6 (`Hiện nay`)** |
| ![08/04/1975 Dấu tích bom](./assets/stations/san-thuong/card-4-1975-bomb-mark.png) | ![30/04/1975 Xe tăng](./assets/stations/san-thuong/card-5-1975-tank.png) | ![Hiện nay UH-1](./assets/stations/san-thuong/card-6-present-uh1.png) |

### ST — Mảnh 4 (`AircraftJigsawQuizGame`): Ghép nhanh hiện vật + Chọn loại máy bay
- Bước 1: Ghép nhanh 4 mảnh (lưới **2×2**, bấm 2 ô để đổi chỗ) của bức ảnh chiếc UH-1 (`card-6-present-uh1.png`).
- Bước 2: Sau khi ảnh hiện rõ, mở 4 đáp án A/B/C/D để chọn đúng `B. UH-1 Huey`.

---

## 4. Đặc tả Component cho Trạm 5: Thông Tin Dưới Hầm (`02_questions_tang_ham_thong_tin.json`)

### TH — Mảnh 1 (`BlueprintPasscodeGame`): Giải mã 5 chữ số (`25210`)
- Hiển thị 5 ô nhập số `[A] [B] [C] [D] [E]` (auto-focus sang ô tiếp theo, hỗ trợ Backspace) kèm 4 dòng gợi ý A, B, C, D-E.
- Có nút/thẻ mở rộng **"Xem Bản vẽ kỹ thuật (KS. Phan Văn Điển)"** theo phong cách giấy blueprint xanh đậm chứa sẵn `blueprintReferenceCard.specs` để người chơi tự đọc và nhặt số ghép thành `25210`.

### TH — Mảnh 2 (`DualRotaryDialGame`): Vặn 2 núm thông số (`72,5 m` & `500 kg`)
- Thiết kế 2 núm xoay kiểu thiết bị quân sự bằng SVG/CSS:
  - Núm 1: `45,0 m` | `60,5 m` | `72,5 m` | `85,0 m` | `100 m` (Đáp án: `72,5 m`).
  - Núm 2: `100 kg` | `250 kg` | `500 kg` | `1.000 kg` | `2.000 kg` (Đáp án: `500 kg`).
- Hỗ trợ bấm vào từng nấc xung quanh núm hoặc bấm nút xoay trái/phải (`◄ / ►`) để thao tác dễ dàng trên cả desktop lẫn mobile.

### TH — Mảnh 3 (`MorseVisualDecodeGame`): Giải mã Morse trực quan (Không âm thanh)
- Hiển thị khung máy điện báo có đèn LED nhấp nháy theo chuỗi `.-.  .-  -..  ..  ---` (mã hóa chữ `RADIO`) và dãy ký hiệu chấm-gạch rõ ràng.
- Có bảng tra Morse rút gọn (`referenceTable`) ngay bên dưới để người chơi tự đối chiếu.
- Bên dưới là 4 lựa chọn thiết bị A/B/C/D → chọn đúng `B. Máy vô tuyến điện`.

### TH — Mảnh 4 (`PhotoVerifyWithDemoGame`): Chụp ảnh Máy vô tuyến điện quân sự
- Tái sử dụng đúng modal/flow check-in ảnh của app: **Mở camera**, **Tải ảnh lên**, và **Dùng ảnh mẫu (Demo)**.
- Khi bấm **Dùng ảnh mẫu (Demo)** (hoặc xác thực ảnh hợp lệ): hiển thị thông báo xác thực thành công + Thẻ kiến thức → Lật mảnh.

---

## 5. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] 6 ảnh thật của Trạm 4 được copy đúng vào `public/images/stations/san-thuong/` và hiển thị sắc nét.
- [ ] Không có lỗi liên quan đến audio/mp3 (đã tắt hoàn toàn audio theo yêu cầu).
- [ ] `npm run build` và TypeScript type-check pass 100%.
- [ ] Chơi trọn vẹn cả 8 minigame (4 ở Sân Thượng, 4 ở Tầng Hầm), lưu tiến độ khi reload, cộng 150 XP idempotent khi hoàn thành mỗi trạm.
- [ ] Responsive mượt trên Desktop (`1280px+`) và Mobile (`375px`).
