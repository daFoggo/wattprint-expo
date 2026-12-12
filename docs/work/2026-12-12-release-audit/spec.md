# Audit trước khi push (2026-12-12)

Lane M. Chủ project: làm nốt việc trong docs, audit kỹ theo sdlc, lint, test, build, push cả ba repo lên `main`.

## Yêu cầu mà phần code chưa review phải đạt

Expo (sau `019d3b1`):

- Phản hồi trên emulator OF-03..OF-08: [owner-feedback.md](../2026-12-12-fe-logic-audit/owner-feedback.md).
- Giao diện gọn: một dòng phụ dưới số chính, hai số cùng ý một dòng, không thẻ lồng thẻ.
- Đang dùng: treemap thiết bị, cảnh báo gộp vào danh sách 24 giờ, mở bằng sheet; không banner, không đoạn văn.
- Icon thiết bị tô màu theo nhóm công suất; đỏ chỉ cho cảnh báo nặng.
- List: nền nhấn tràn hai mép, vạch ngăn mềm tràn hai mép.
- Thống kê: chênh lệch ngày tính cùng cửa sổ 24 giờ với biểu đồ; link theo thứ tự ngày, thiết bị, điện chờ, nhà tương tự.
- "Khác" đứng cuối danh sách thiết bị.
- Ảnh tài khoản Google (claim `picture`, chỉ https) trên avatar.

Web và backend: claim `picture` tới avatar của dashboard; CSP chỉ thêm `*.googleusercontent.com`; realm thêm mapper và
thuộc tính hồ sơ `picture` mà người dùng không tự sửa được.
