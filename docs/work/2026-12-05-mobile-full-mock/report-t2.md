# Báo cáo Task 2 · Dữ liệu chung

Ngày 2026-12-05. Lane L, [spec](spec.md) và [plan](plan.md) đã duyệt. Snapshot bắt đầu
`02db3ac70c63ed8bff1854d8f52c28da8d4c8740` trên cây làm việc chung.

## Kết quả

- Sáu feature mock dùng Zod để kiểm fixture lúc nạp và dùng `mockResponse` trong query. Test xác nhận `empty`,
  `daily`, `noHome`, `viewer`, 404 cho ID lạ, và các tham chiếu thiết bị trong cảnh báo, theo dõi, kế hoạch.
- Nhà Thảo Điền dùng 312 kWh kỳ này, tương ứng 842.076 đ. Dự báo 1.331.285 đ, sang bậc 6 ngày 11/12.
  Kỳ trước là 1.178.397 đ. Tám thiết bị cộng thành 842.000 đ sau khi làm tròn từng hàng. `withMoney`
  trả `share` là tỷ lệ từ 0 đến 1 khi danh sách khớp tổng của nhà.
- Biểu giá mock lấy bộ lịch sử sáu bậc trong migration 20261101_d7b3f9a2c6e4_initial_billing_module.py
  của wattprint-fastapi, với VAT 8%. Cùng migration có bộ năm bậc hiệu lực từ 01/11/2026. Task này
  dùng bộ sáu bậc theo yêu cầu của mock và ảnh duyệt. Biên dự báo lấy chi phí tại mức kWh dự báo ±5%.
- Các query cố định gọi dạng `homeQuery()`, `devicesQuery()` và tương tự. Màn sửa cache kế hoạch
  dùng `planKeys.current()`. Màn sửa cache cảnh báo dùng `alertsKeys.list()`. Bản ghi kế hoạch có
  `weeks` để màn chi tiết vẽ cột. Lịch sử kế hoạch trả tóm tắt.
- `HeaderActions` dùng profile từ `useMe`, hiện chấm khi có cảnh báo chưa xem, mở `/alerts` và
  `/settings`. Test xác nhận hai đích, chữ tắt và trạng thái đã xem. Dữ liệu công suất trên các hàng
  thiết bị đã duyệt cộng thành 1.300 W từ ba thiết bị đang bật. Ảnh Đang dùng ghi 1.362 W từ bốn thiết bị.
- Cập nhật tài liệu client state và bản tóm tắt kiến trúc của skill WattPrint theo cây mới. Chỉnh định dạng
  tham chiếu cũ trong backlog, báo cáo tháng 10 và plan theo kết quả của bộ kiểm liên kết.

## Kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand` với năm suite Task 2 | Đỏ trước triển khai do thiếu các module mới và `formatMoneyShort`. Lần bổ sung test xác nhận chênh tổng kWh ngày và chữ ký cache key trước khi sửa. |
| `pnpm exec jest --runInBand` với năm suite Task 2 và `src/lib/mock.test.ts` | 6 suite, 26 test đạt. |
| `pnpm exec eslint --max-warnings 0` với 27 tệp TypeScript của Task 2 | Đạt, 0 lỗi và 0 cảnh báo. |
| `pnpm exec prettier --check` với cùng 27 tệp | Đạt. |
| `pnpm exec tsc --noEmit` | Đạt. |
| `pnpm exec jest --runInBand scripts/boundaries.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts` | 3 suite, 60 test đạt. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts` | 106 test đạt, gồm mọi tài liệu thuộc Task 2. Một test ngoài phạm vi rớt ở báo cáo native auth. |
| `npx expo-doctor` | Đạt 20/20. |

Báo cáo ngoài phạm vi [native auth](../2026-12-05-mobile-native-auth/report.md) còn năm tham chiếu bị bộ
kiểm đánh dấu thiếu đường dẫn tại lần chạy toàn repo. Chúng trỏ tới main.tsx, frame.tsx,
wattprint-fastapi/docs/system/auth/keycloak.md, device-states.tsx và keycloak.md.

Kiểm giao diện sáng/tối, ảnh chụp, logcat và số từ chờ màn gắn `HeaderActions`. Task này không dùng
emulator theo phân công. Coordinator chạy `pnpm format:check && pnpm check` và review sau khi các worker
cùng đợt bàn giao. Task 2 bàn giao thay đổi chưa commit.
