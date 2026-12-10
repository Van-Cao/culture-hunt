# Trạm 4–5: triển khai và nghiệm thu

## Tích hợp

- `truc-thang-tren-mai` → checkpoint `rooftop`; `thong-tin-duoi-ham` → `bunker`. Giữ nguyên thứ tự năm trạm, lịch sử lượt chơi và thưởng 150 XP/trạm một lần suốt tài khoản.
- [Cấu hình minigame](../../lib/palace/stations/terminal-configs.ts) giữ ID, câu hỏi, gợi ý, thẻ kiến thức và toàn bộ đoạn truyện của hai JSON gốc. Đáp án chấm điểm được tách khỏi mã phía trình duyệt.
- [Các minigame](../../components/palace/stations/TerminalGames.tsx) dùng chung [khung trạm](../../components/palace/stations/StationCheckpoint.tsx), hiệu ứng tách/lật mảnh, xác thực checkpoint và tiến độ lưu trên máy chủ. Cờ lật ảnh được lưu theo lượt chơi trên trình duyệt, luôn đối chiếu đáp án đúng trên máy chủ.
- Cả hai trạm đặt `audioEnabled: false`: chỉ **Đọc câu chuyện** / **Tiếp tục**; không gắn audio, dò MP3 hay gọi TTS. Morse có chuỗi chấm–gạch và LED, hỗ trợ dừng/phát lại và chế độ giảm chuyển động.

## Ảnh thật

- Đủ sáu ảnh PNG gốc được giữ nguyên tại [san-thuong](../../public/images/stations/san-thuong/), không xóa watermark hoặc nâng độ phân giải giả.
- Giao diện dùng bản WebP tối ưu, tối đa 1280px và không phóng lớn ảnh nguồn; các PNG gốc vẫn được giữ đủ để đối chiếu.
- Ảnh thẻ 1 nhỏ 513 × 202 được thay khi hiển thị bằng bản XH-40 783 × 600 từ [Wikimedia / U.S. Army](https://commons.wikimedia.org/wiki/File:Bell_XH-40.jpg). Đây là ảnh nguyên mẫu minh họa nguồn gốc UH-1, không khẳng định chụp năm 1959.
- Ảnh chân dung 4096 × 2621 từ [Báo Nhân Dân](https://nhandan.vn/special/AH-Nguyen-Thanh-Trung/), không dùng ảnh sinh bởi AI.
- Ảnh Demo máy vô tuyến 760 × 506 từ bài ảnh [Kiến Thức](https://kienthuc.net.vn/di-san/dia-dao-tru-an-cua-chop-bu-che-do-sai-gon-gio-the-nao-321866.html), đúng phòng chứa đài phát vô tuyến, không dùng ảnh máy viễn ấn thay thế. Ảnh toàn cảnh tầng hầm dùng lại ảnh thật đã có của Dinh.
- Các ảnh hiện vật đương đại minh họa sự kiện trên thẻ thời gian; mốc lịch sử không phải ngày chụp ảnh. Ảnh nhỏ chỉ hiển thị trong khung phù hợp, không phóng toàn màn hình vượt nguồn.
- [Manifest ảnh](../../content/palace/stations/assets.json) chứa nguồn, kích thước và SHA-256. Chạy `node scripts/prepare-terminal-assets.mjs` để cập nhật; script chuẩn bị ảnh hai phòng trước giữ nguyên các mục mới.

## Xác thực hiện vật

- Tái sử dụng camera/tải ảnh/ảnh mẫu của app; không kích hoạt lại spotlight khi vào minigame hiện vật.
- `/api/palace/artifact` kiểm tra người sở hữu lượt chơi, thứ tự trạm, checkpoint đã nhận diện, giới hạn tệp và ảnh đọc được.
- Khi không cấu hình AI: chỉ chấp nhận ảnh gần trùng tham chiếu thật; ảnh mới chưa khớp trả về hướng dẫn chụp lại hoặc Demo. Nếu có cấu hình AI, đối chiếu đúng máy thu/phát vô tuyến thay vì chỉ nhận ra căn hầm.
- Ảnh Demo được ghi riêng là `radio:sample`; ảnh thật khớp là `radio:verified`. Máy chủ yêu cầu bằng chứng thuộc cùng lượt chơi trước khi chấm mảnh 4; gửi thẳng đáp án không thể tự mở mảnh.
- Không lưu ảnh người chơi; chỉ lưu kết quả nhận diện và chế độ. Camera thật cần HTTPS/localhost và quyền camera của trình duyệt.

## Kiểm tra

- `npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm test`.
- Bộ kiểm thử bao gồm lời giải hợp lệ/không hợp lệ của hai trò ghép hình, đủ tám minigame, bằng chứng ảnh theo lượt chơi, ảnh không liên quan, tải lại, thưởng đồng thời và chơi lại không tăng XP.
- Chơi cả tám minigame trên trình duyệt với dữ liệu SQLite tạm riêng; thử đáp án sai rồi đúng, đọc trọn câu chuyện, chuyển trạm và hoàn thành hành trình 750 XP.
- Kiểm tra 1280 × 900 và 375 × 812; không có audio element hoặc yêu cầu audio/MP3 khi mở hai câu chuyện.
- Đã kiểm tra chuyển VI/EN, reload sau khi lật mảnh, điều khiển núm bằng bàn phím, tải ảnh máy viễn ấn bị từ chối và ảnh radio tham chiếu được chấp nhận.
