# Vùng: Đang dùng, Nhà, Thời tiết

Đọc trước: brief-common.md cùng thư mục.

Báo cáo ghi vào: report-energy.md

Phạm vi:
- Web: features/energy (days, expected, power, rooms, confidence, queries, components), features/home (tạo/tham gia nhà, mã mời, thành viên, vai trò), features/weather, lib/time.ts, lib/price.ts (phần hiển thị năng lượng).
- App: src/features/energy, src/features/household, src/features/weather, màn Đang dùng/Nhà trong src/app, src/lib/format.ts.
- Chú ý: bong bóng/dự kiến/độ tin cậy, cách tính công suất hiện tại, chia theo phòng, chọn ngày, join nhà lỗi một phần, quyền thành viên.
