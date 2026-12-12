# Phản hồi của chủ project trên emulator (2026-12-12)

Sửa sau khi xong F2–F5 đang dở. Mỗi mục theo sdlc (test trước nếu có logic, review, kiểm trên emulator).
Đánh dấu khi xong: trạng thái, commit.

| # | Màn | Vấn đề | Hướng xử lý đề xuất | Trạng thái |
| --- | --- | --- | --- | --- |
| OF-01 | Wappi | Câu hỏi mới hiện hai lần: Q, "Wappi đang đọc", Q. | Nguyên nhân gốc: F4 đổi `updateAnswer` thành `finish`, nên `accepted` không còn ghi vào lượt khi có `meta`. Khi thread đã lưu Q, `mergeMessages` vẫn chèn Q cục bộ. Sửa: ghi `accepted` vào lượt ngay ở `meta`. Test `use-chat.test.tsx`. | xong (`adecd3e`) |
| OF-02 | Đang dùng | "24 giờ qua" mở rộng tại chỗ, không thu gọn được (nút ở cuối danh sách dài, bị thanh tab che), cách xem kém. | Giữ 5 dòng mới nhất và hàng "Xem cả 24 giờ (N)" mở màn riêng, nhóm theo giờ, FlashList. Back là đóng. Web: khung cố định cuộn bên trong (component DeviceTimeline của web, cao 290 px). | xong (`e971382`) |
| OF-03 | Theo phòng | Tiêu đề "Theo phòng" nhưng nội dung là theo thiết bị; dự án không có điện theo phòng. | Đối chiếu web (route và tiêu đề); đặt tên đúng nội dung (theo thiết bị), sửa route/nhãn nơi dẫn vào. | xong (`5930b7b`) |
| OF-04 | Tiền điện | Bảng "Hóa đơn kỳ này & VAT" không có màu cho các bậc. | Dùng cùng màu bậc với tier ladder (F1 đã có màu bậc); chấm/thanh màu cạnh tên bậc, bậc chưa dùng nhạt đi. | xong (`00dda44`) |
| OF-05 | Thống kê | Biểu đồ công suất không bắt đầu sát mép trái. | Nguyên nhân: nhãn trục Y chiếm cột riêng bên trái, nhãn X trải cả bề ngang nên lệch. `LineChart` cho vùng vẽ full width, nhãn max nằm trong phần đệm trên, bỏ nhãn 0. Kiểm trên emulator (Thống kê). | xong (`a1fbfd4`) |
| OF-06 | Tiền điện | Card "Kỳ này" và card "Dự kiến cuối kỳ" xếp trên dưới, khó hiểu. | Gộp thành một khối: số đến nay, dự kiến cuối kỳ và bậc, một thanh tiến độ kỳ; hành động lập kế hoạch ở dưới. | xong (`7e72ad0`, `b20cf3e`) |
| OF-07 | Chi tiết thiết bị | "Dự báo 7 ngày tới" khó hiểu (thanh khoảng + chấm, nhãn ngày xuống dòng). | Thay bằng cột theo ngày (giống chart ngày ở trên), khoảng có thể là râu mảnh; nhãn ngày ngắn một dòng ("T2 14"). | xong (`5d2f979`) |
| OF-08 | Wappi | Avatar Wappi giật, không mượt như web. | Nguyên nhân là code, không phải GPU: `wappi-avatar.tsx` tự giới hạn 15 fps (`FRAME_MS = 1000/15`), và mỗi frame gọi `setState`, nên React dựng lại cả cây `react-native-svg` (khoảng 30 Path) trên luồng JS. Web chạy theo `requestAnimationFrame` (60 fps) và ghi thẳng thuộc tính SVG, không qua React. Sửa: vẽ bằng Skia (đã cài, 2.14). Frame của engine đưa vào shared value của Reanimated; Skia vẽ lại ở luồng UI, không re-render React; 60 fps; dừng khi đã đứng yên hoặc khuất màn. Đo lại jank như PERF-05. | xong (`b5a5cb6`, vẽ bằng Skia; chưa đo đủ 60 fps trên bản dev) |
