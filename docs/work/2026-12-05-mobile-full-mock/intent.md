# Intent: app mobile đủ mọi màn (mock)

Source: người dùng 2026-12-05. Record: không có ticket. Lane L.

Lời người dùng: "remake thử full app với toàn bộ các màn y hệt từ đầu đến cuối (mock), chưa cần nối chức năng thật... kết hợp check thêm cả trên web http://localhost:11092/... tự động đề xuất, làm việc, review, sửa đổi đến khi nào ra bản cuối cùng tốt nhất, đẹp nhất, hợp lí nhất thì thôi, không dừng lại."

- Kết quả: app Expo chạy trên emulator, đủ mọi màn và luồng của web (docs/business), dữ liệu giả, chưa nối API. Auth thật đã làm giữ nguyên.
- Đã chốt: design system Sense (ngôn ngữ thị giác, KHÔNG remake app Sense), theo tính năng WattPrint, rất ít chữ, một hình chính mỗi màn; gluestack làm gốc, tự do tuỳ biến và sáng tạo; thanh tab Material 3; tab: Đang dùng, Tiền điện, Wappi (giữa, avatar thật như web), Thống kê, Thiết bị; Cảnh báo từ chuông, Cài đặt từ ảnh đại diện.
- Giả định của coordinator: làm trong app Expo, không phải HTML.
- Người dùng uỷ quyền mọi quyết định: coordinator tự duyệt intent, spec, plan. Không commit, không đổi realm, không eas build.
