# Intent: app Expo dùng cùng logic FE với web

Record: yêu cầu chủ project 2026-12-12 (chat).

- Lời chủ project: "rà kĩ lại mọi chức năng đã làm trong expo, có sử dụng cùng logic như web ko ... giai đoạn đầu ko hề tham
  khảo các nhóm logic từ FE". Sau đó: làm tự động đến khi xong hết, không để debt; thêm hiệu năng, animation, UI.
- Kết quả mong muốn: mọi chức năng của app cho cùng kết quả và hành vi với web (dữ liệu, công thức, trạng thái, hành động
  ghi, cache, chuỗi), trừ khác biệt đã duyệt cho mobile (thông báo điện thoại thay email, bố cục mobile).
- Chạm: toàn bộ `src/features`, `src/screens`, `src/lib`, `src/i18n` của wattprint-expo. Web và backend chỉ đọc, trừ khi
  web sai (khi đó sửa cả web, như lần đơn giá theo thiết bị).
- Ràng buộc: CLAUDE.md dự án (sdlc lane L, ponytail, test trước cho logic, review R1-R3, commit local theo giai đoạn).
- Duyệt: chủ project giao quyền quyết định ("cứ thực hiện ... tự động hết"), nên artifact này coi như đã duyệt.
