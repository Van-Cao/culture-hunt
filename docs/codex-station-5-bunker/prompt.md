  # Codex: Cấu trúc lại Trạm 05 – Thông Tin Dưới Hầm

  ## Bối cảnh
  Trạm 05 bị người chơi đánh giá là "đánh đố":
  - MG1 in sẵn đáp án mà vẫn khó trình bày (4 gợi ý + bản vẽ + 5 ô nhập, cộng bàn phím mobile che nửa màn hình).
  - MG2 là đoán mò (không có dữ kiện), và số liệu 500 kg mâu thuẫn với "2 tấn" ở MG1.
  - MG3 giải ra RADIO rồi lại chọn ABCD hiển nhiên, đồng thời làm lộ đáp án MG4.

  Trạm được viết lại thành một chuỗi có câu chuyện: **Mở cửa hầm → Đo đường hầm → Giải tín hiệu → Tìm thiết bị**. Mỗi game một kiểu chơi khác nhau.

  ## Quy tắc làm việc (tiết kiệm token)
  - CHỈ đọc/sửa các file liệt kê. Không quét repo.
  - Tái dùng: `QuestionPrompt` (phiếu lưu trữ), thẻ `.opt`, `.pf-craft-layout.is-play` / `.is-result`, `ZoomableImage compact`, `SheetSubmit`/`SheetActions`, `RulerSliderGame`/`SmoothRange` nếu hợp.
  - **Giữ nguyên `id` của 4 minigame** để không mất tiến trình đã lưu. Giữ `type` nếu có thể, chỉ đổi khi ghi rõ bên dưới.
  - Giữ song ngữ `t("vi","en")`. Bản tiếng Anh của config nằm trong `content/palace/stations/terminal-en.json` (tra theo câu tiếng Việt), nên mỗi khi đổi câu tiếng Việt phải cập nhật khóa tương ứng.
  - Màn chơi không có thanh cuộn ở 360×640, 390×844, 768×1024, 1280×720, 1440×900. **Không màn chơi nào được bật bàn phím ảo.**

  ## File liên quan
  - `lib/palace/stations/terminal-configs.ts` (khối `bunker`), `terminal-types.ts`, `answers.ts`, `index.ts` (chỉ chỗ map type → kiểu đáp án).
  - `content/palace/stations/answers.json`, `content/palace/stations/terminal-en.json`.
  - `components/palace/stations/TerminalGames.tsx` (`BlueprintPasscodeGame`, `DualRotaryDialGame`, `MorseVisualDecodeGame`), `MorseDecoder.tsx`, `StationVisuals.tsx` (`BunkerSection`), `StationDiscovery.tsx`, `station-copy.ts` (khối `bunker`).
  - `components/palace/stations/terminal.css`, `experience-polish.css`.
  - `tests/terminal-stations.test.ts`.

  ## Số liệu dùng (tài liệu nhóm đã duyệt, không tự thêm số khác)
  Hầm gồm 2 khu chức năng (chỉ huy – tác chiến & trú ẩn sâu). Tường bê tông cốt thép bọc thép dày 5 mm. Khu trú ẩn sâu nhất chịu bom 2 tấn. Tổng chiều dài hệ thống hầm 72,5 m. KS. Phan Văn Điển thiết kế. Liên lạc khẩn cấp bằng máy vô tuyến điện.

  ---

  ## MG1 – Cửa hầm: khóa số 3 bánh xe (`th-m1-blueprint-passcode`, giữ type)
  **Ý tưởng:** số liệu được GIẤU trong bản vẽ mặt cắt. Người chơi quan sát bản vẽ và vuốt khóa số. Không còn danh sách thông số in sẵn đáp án, không còn ô nhập.
  - **Config:** `codeLength: 3`, đáp án `"252"` (`answers.json`). Thay `clues` bằng 3 câu gợi ý ngắn:
    - A: "Hầm chia thành mấy khu?"
    - B: "Lớp thép bọc tường dày mấy mm?"
    - C: "Khu trú ẩn sâu nhất chịu được bom mấy tấn?"
    - Bỏ hoàn toàn `blueprintReferenceCard.specs` và chi tiết Mercedes W110. Cập nhật `knowledgeCard`: title `"Mật mã cửa hầm: 2 – 5 – 2"`, body nhắc 3 số liệu trên + KS. Phan Văn Điển.
  - **Bản vẽ mặt cắt** (vẽ lại `BunkerSection`, SVG phong cách blueprint: nền `#1f3b4d`, nét `#cfe3ec`, lưới mảnh). Số liệu phải tìm bằng mắt, không ghi sẵn thành chữ:
    - A: 2 khoang có nhãn "KHU CHỈ HUY" và "KHU TRÚ ẨN". Người chơi tự đếm, không ghi số 2.
    - B: một callout phóng to mép tường có thước đo, ghi "THÉP 5 mm".
    - C: biểu tượng quả bom phía trên khu trú ẩn, ghi "≤ 2 t".
    - Chạm callout nào thì gợi ý tương ứng sáng lên (giúp nhận ra mối liên hệ), không tự điền số.
  - **Khóa số:** 3 bánh xe dọc 0–9 kiểu khóa vali bằng đồng (`#b8913f` / `#6b5626`). Mỗi bánh xe là cột cuộn có `scroll-snap`, vuốt hoặc kéo bằng chuột, nút ▲▼ 44px, phím ↑↓. Chữ số 32px Lora. Trên mỗi bánh xe có nhãn A/B/C và câu gợi ý tương ứng (14px) đặt ngay cạnh.
  - **Bố cục:** desktop có bản vẽ bên trái (≤ 60% chiều rộng) và phiếu câu hỏi + 3 bánh xe (kèm gợi ý) bên phải. Mobile: bản vẽ ≤ 34dvh, rồi phiếu, rồi 3 bánh xe xếp một hàng ngang (gợi ý A/B/C dạng chip nhỏ chạm vào để xem).
  - **Nút "Mở cửa hầm"** nằm trong footer.
    - Đúng: hiệu ứng **cửa hầm thép** (vòng tròn có tay quay xoay 270° rồi hai nửa cửa trượt ra, 900ms), sau đó sang màn kết quả.
    - Sai: khóa rung ngang 300ms và bánh xe sai **không** bị chỉ ra (giữ thử thách).
    - Với `prefers-reduced-motion`: chỉ fade.

  ## MG2 – Đo đường hầm: thước dây (`th-m2-rotary-dials`, đổi type → `ruler_slider`)
  - **Config:** `type: "ruler_slider"`, `question: "Hệ thống hầm ngầm dài bao nhiêu mét?"`, `config: { min: 0, max: 100, step: 2.5, initialValue: 10, unit: "m" }`. Đáp án `"72.5"` (`answers.json`, type `ruler_slider` có min/max/step theo `answers.ts`). Bỏ `dials` và câu hỏi 500 kg. `knowledgeCard`: title `"Đường hầm dài 72,5 m"`, body chỉ nói chiều dài (bỏ 500 kg).
  - **Giao diện riêng** (thêm `variant: "tunnel_measure"` vào config hoặc nhận diện theo id; render component mới `TunnelMeasureGame`, có thể bọc logic của `RulerSliderGame`):
    - Bản vẽ mặt bằng đường hầm nằm ngang (cùng style blueprint MG1), có các khúc rẽ nhẹ. Hai đầu là cửa hầm A và B. Có thước tỉ lệ "0 — 10 m".
    - **Thước dây** màu vàng kéo từ đầu A. Người chơi kéo tay cầm dọc đường hầm (bám theo đường path của hầm, dùng `getPointAtLength`). Số mét hiện trên bubble theo thời gian thực, snap theo bước 2,5 m, kèm tiếng "tách" bằng rung `navigator.vibrate?.(8)` mỗi nấc 10 m.
    - Dây đã kéo thì đổi màu vàng đậm, đoạn chưa đo nét đứt.
    - Thao tác phụ: nút −/+ 2,5 m (44px) và phím ←→.
    - Nút "Chốt số đo" nằm trong footer. Sai thì có gợi ý `onWrong`: "Kéo hết tới cửa B nhé, đừng dừng giữa đường!".
  - **Bố cục:** bản vẽ chiếm toàn chiều rộng (desktop ≤ 45dvh chiều cao, mobile ≤ 32dvh). Phiếu câu hỏi ở trên, số đo lớn (40px Lora) ở dưới bản vẽ.
  - Xoá `DualRotaryDialGame`, `DialGame` type và CSS `.terminal-dial*`, `.terminal-knob*`, `.terminal-detents*` nếu không còn dùng.

  ## MG3 – Tín hiệu Morse: giải từng chữ, bảng đủ A–Z (giữ type `morse_visual_decode`)
  - **Config:** giữ `encodedWord: "RADIO"`. `referenceTable` chuyển thành **đủ 26 chữ A–Z** (mã Morse chuẩn quốc tế), để người chơi không đoán được từ 7 chữ có sẵn. Bỏ `options` và bước chọn ABCD. Đáp án `"RADIO"` (`answers.json` value là chuỗi; cập nhật `answers.ts`/`index.ts` nếu so sánh theo index). `question` ngắn lại: `"Đường truyền khẩn cấp bị gián đoạn. Giải mã tín hiệu Morse để biết thiết bị cần tìm."`. `knowledgeCard`: title `"Tín hiệu: RADIO"`, body: máy vô tuyến điện giữ liên lạc khẩn cấp dưới hầm, rồi gợi ý "Hãy tìm nó ở mảnh ghép tiếp theo".
  - **Giao diện:**
    - Hàng 5 ô chữ trống `_ _ _ _ _`. Ô đang giải được viền vàng.
    - Đèn LED lớn nhấp nháy **nhóm Morse của ô đang chọn**: chấm 180ms, gạch 540ms, nghỉ 180ms, lặp lại sau 1,2s. Bên cạnh hiện chuỗi `· − ·` dạng chữ (font mono 22px) để đối chiếu. Nút "▶ Phát lại".
    - **Bảng tra A–Z:** lưới nút (desktop 9 cột, mobile 7 cột). Mỗi nút gồm chữ cái (16px 600) + mã (12px mono). Chạm một chữ thì điền vào ô hiện tại và tự sang ô kế. Đúng thì ô xanh và LED sang nhóm tiếp. Sai thì ô rung, không tự sửa. Chạm vào ô đã điền để sửa.
    - Nền "máy điện báo" xanh đậm như `.terminal-telegraph` hiện tại, nhưng gọn: padding 16px, không viền 7px.
  - **Bố cục:** desktop có LED + 5 ô bên trái và bảng tra bên phải. Mobile: 5 ô + LED (cao ~120px) ở trên, bảng tra 7×4 ở dưới. Không có ô nhập văn bản.
  - Đủ 5 chữ đúng thì tự gửi `onComplete("RADIO")`, 5 ô lần lượt sáng (stagger 80ms), rồi sang màn kết quả.

  ## MG4 – Hiện vật (giữ nguyên cơ chế chụp/ảnh mẫu)
  - Chỉ đổi copy: config `question: "Tín hiệu đã chỉ đường. Hãy tìm và chụp chiếc máy vô tuyến điện quân sự dưới hầm."`. Cập nhật `station-copy.ts` bunker[3].prompt tương ứng.
  - Áp dụng phiếu câu hỏi và layout `is-play`, không cuộn.

  ## Copy hiển thị (`station-copy.ts` khối `bunker`)
  Phiếu chỉ hiện `prompt`. Viết lại cho khớp, không lộ đáp án:
  1. `["Tìm ba con số trên bản vẽ để mở khóa cửa hầm.", "Find three numbers on the blueprint to unlock the bunker door."]`
  2. `["Kéo thước dây dọc đường hầm để đo chiều dài.", "Drag the tape along the tunnel to measure its length."]`
  3. `["Giải mã tín hiệu Morse để biết thiết bị cần tìm.", "Decode the Morse signal to learn which device to find."]`
  4. `["Tìm và chụp chiếc máy vô tuyến điện quân sự.", "Find and photograph the military radio."]`

  Cập nhật `pieceLabel` MG1 thành "01. Cửa hầm", MG2 thành "02. Đường hầm", MG3 và MG4 giữ nguyên.

  ## Nghiệm thu (bắt buộc)
  1. `npm run lint` và `npm test` đều pass. Cập nhật `tests/terminal-stations.test.ts` cho đáp án mới: `"252"`, `"72.5"`, `"RADIO"`. Thêm test: đáp án cũ `25210`, `[2,2]` và option index đều bị chấm sai.
  2. Chụp Playwright ở **360×640, 390×844, 768×1024, 1280×720, 1440×900**: màn chơi MG1–4, MG1 lúc cửa đang mở, MG2 khi kéo được nửa đường, MG3 khi đã giải 2 chữ, màn kết quả mỗi game. Lưu vào `.culture-hunt/preview/station-05/`.
  3. Bảng `scrollHeight <= clientHeight` cho mọi màn chơi ở 5 kích thước. Xác nhận không màn chơi nào focus vào `input` (không bật bàn phím).
  4. Kiểm tra bàn phím: bánh xe ↑↓, thước ←→, bảng Morse dùng Tab/Enter.
  5. Báo cáo ngắn: file đã sửa, bảng scroll, đường dẫn ảnh, các điểm còn tồn đọng.
