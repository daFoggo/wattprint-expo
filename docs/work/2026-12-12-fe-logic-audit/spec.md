# Spec: sửa lệch logic FE giữa app và web

Nguồn: 5 báo cáo audit trong thư mục này (`report-energy|money|insight|copilot|platform.md`), base expo `21a00b7`,
web `e1797f9`. Tổng: 20 MUST, 65 SHOULD, 19 MINOR (trước khi gộp trùng).

## Yêu cầu

R1. Mọi phát hiện MUST, SHOULD, MINOR trong 5 báo cáo được xử lý: sửa theo hành vi web, hoặc có `Ruling:` trong `review.md`
    (chỉ khi khác biệt là quyết định mobile đã duyệt hoặc web sai; web sai thì sửa web).
R2. Logic tính toán (tiền, bậc, kỳ, tiến độ kế hoạch, ngày theo giờ Việt Nam, chọn ngưỡng, lọc cảnh báo, phân tích stream)
    nằm trong hàm thuần có test, theo đúng công thức web; màn hình chỉ gọi hàm đó.
R3. Chuỗi vi/en nghĩa giống web (đặc biệt "tháng này" và "kỳ này"); số tiền chi tiết hiển thị đủ đồng.
R4. Cache: key có tham số ngày/nhà; mutation invalidate đúng như web; xoá lịch sử thì xoá cache năng lượng/tiền.
R5. Không thêm debt. `shortcut:` chỉ khi bị chặn thật và phải ghi trong báo cáo cuối.

## Quy tắc quyết định khi lệch

1. Web là chuẩn. 2. Khác biệt mobile đã duyệt giữ nguyên (push thay email, trang Thông báo, bố cục mobile, ít chữ kiểu Sense).
3. Nếu web sai rõ ràng (ví dụ ngày, tiền), sửa cả web trong `wattprint-nextjs` theo cùng hàm, có test.
4. Thiếu endpoint backend: không đổi backend trong đợt này trừ khi bắt buộc; ghi vào báo cáo để coordinator quyết.

## Areas of concern

- MON-01 / MON-07 / phần phòng và thiết bị của report-insight trùng gốc: một chủ duy nhất (task money).
- ENR-01/02 (thành viên daily): web hiển thị hôm nay; app hiển thị hôm qua do quyền daily. Kiểm backend: nếu `today_kwh`
  của daily bị chặn thì giữ hôm qua nhưng lấy đúng ngày và tiền từ backend.
- PLT-01 quyền Wappi theo mức chia sẻ: đụng quyền riêng tư, test kỹ payload.
- Nhiều worker cùng một worktree: phạm vi file không chồng nhau (plan.md).
