# Task 8 · Thiết bị

2026-12-05. Expo SDK 58, React Native 0.88. Lane L theo [plan đã duyệt](plan.md) và [spec](spec.md).

## Bàn giao

- Danh sách dùng HeaderActions và DeviceIcon. Các hàng xếp theo tiền kỳ này và hiện phần trăm của tiền nhà.
  Chiều dài thanh so với thiết bị đứng đầu theo ảnh duyệt. Ước tính độ tin cậy thấp có dấu ≈ và thanh vạch đứt.
- Chi tiết dùng DetailHeader, Headline, EyebrowCard và BarChart. Bên dưới biểu đồ 30 ngày có công suất 24 giờ,
  lượt chạy, dự báo, bất thường nếu có và thông tin thiết bị. Giờ lượt chạy theo múi giờ Việt Nam.
- Quyền Theo ngày ẩn W và hoạt động 24 giờ. Khách demo vẫn lập được kế hoạch và không thấy nút Theo dõi.
  Nút Lập kế hoạch truyền ID gợi ý theo spec và hợp đồng chọn trước của màn Plan. Theo dõi truyền ID thiết bị.

## Kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/devices` trước triển khai | 5 test đỏ do hai màn còn là phần giữ chỗ. |
| `pnpm exec jest --runInBand src/screens/devices src/features/devices/components src/i18n/areas.test.ts src/screens/shared/device-money.test.ts` | 3 suite, 8 test đạt. |
| `pnpm exec eslint --max-warnings 0 --no-warn-ignored src/screens/devices src/features/devices/components` | Mã thoát 0. |
| `pnpm exec prettier --check` trên các tệp TSX và hai locale của Task 8 | Mã thoát 0. |
| `pnpm exec tsc --noEmit` | Mã thoát 1. Các tệp báo lỗi ở ngoài phạm vi Task 8, liệt kê bên dưới. |
| `pnpm exec jest --runInBand scripts/boundaries.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts` | 3 suite, 60 test đạt. |
| `npx expo-doctor` | 20/20 kiểm tra đạt. |
| `git diff --check` giới hạn ở các đường dẫn Task 8 | Mã thoát 0. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t report-t8.md` | Báo cáo đạt kiểm tra đường dẫn. |

Typecheck báo lỗi ở `src/app/(app)/stats/peers.tsx`, `src/app/(app)/stats/rooms.tsx`,
`src/app/(app)/stats/standby.tsx`, `src/features/copilot/replies.ts`,
`src/screens/plan/plan-builder.tsx`, `src/screens/plan/plan.test.tsx`, `src/screens/stats/stats.test.tsx`
và `src/screens/wappi/wappi.test.tsx` trong lần chạy trên cây dùng chung.

## Còn kiểm tra

- Coordinator kiểm tra deep link, chế độ sáng và tối, giao diện biểu đồ Skia, ảnh đối chiếu, log ReactNativeJS,
  kịch bản trên thiết bị và số từ phần đầu màn chi tiết. Task 8 bỏ qua ADB theo phân công.
- Coordinator chạy bộ format và kiểm tra toàn repo ở cuối đợt, rồi review. Task 8 chưa commit.
- Hook gợi ý Mobbin best-practices. Không tìm thấy skill trong các thư mục skill cài đặt.
  Giao diện dùng ảnh Thiết bị đã duyệt của WattPrint.
