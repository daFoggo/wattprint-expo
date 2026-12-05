# Task 7 · Thống kê

2026-12-05. Expo SDK 58, React Native 0.88, TanStack Query 5, Victory Native 42.
Lane L theo [plan](plan.md) và [spec](spec.md) đã duyệt.

## Bàn giao

- Thống kê mở ở khoảng Tháng. Đổi khoảng chọn query key tương ứng. Biểu đồ dùng cột kWh kỳ này,
  đường mờ kỳ trước và nhãn trục bằng RN Text. Khi mọi cột bằng 0, màn hiển thị trạng thái trống.
  Nhà chỉ có dữ liệu ngày bỏ khoảng Ngày, hiện “Theo ngày” và hiển thị kWh thay cho W ở thẻ Điện chờ.
- Thẻ Hộ tương tự hiển thị chênh lệch tổng kWh. Màn chi tiết dùng percentile cho cả thanh vị trí
  và số phần trăm, kèm cỡ nhóm. Điện chờ tính tiền tháng từ công suất nền, 720 giờ và giá điện
  trung bình kỳ này. Nút giảm điện chờ mở kế hoạch với ID gợi ý từ dữ liệu. Theo phòng cộng tiền
  thiết bị qua `src/screens/shared/device-money.ts`, gồm một hàng riêng cho thiết bị chưa gán phòng.
- Bốn màn dùng trạng thái tải, lỗi, ngoại tuyến và trống có sẵn. Query nhà trả null thì hiển thị
  NoHome.

## Kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/stats` trước triển khai | 7 test đỏ vì các màn còn là chỗ giữ. |
| `pnpm exec jest --runInBand src/screens/stats src/features/energy/hooks src/i18n/areas.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts scripts/boundaries.test.ts` | 6 suite, 72 test qua. Task 7 có 7 test qua. |
| `pnpm exec eslint --max-warnings 0 src/screens/stats src/features/energy/components/usage-chart.tsx` | Mã thoát 0. |
| `pnpm exec prettier --check src/screens/stats src/features/energy/components/usage-chart.tsx src/i18n/locales/areas/stats.en.json src/i18n/locales/areas/stats.vi.json` | Mã thoát 0. |
| `pnpm exec tsc --noEmit` | Mã thoát 1. Lần cuối chỉ báo lỗi ở bốn file ngoài Task 7, liệt kê bên dưới. |
| `npx expo-doctor` | 20/20 kiểm tra qua. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t report-t7.md` | Tham chiếu trong báo cáo qua kiểm tra. |

Lần typecheck cuối báo lỗi ở `src/features/copilot/replies.ts`, `src/screens/plan/plan.test.tsx`,
`src/screens/wappi/wappi.test.tsx` và `src/screens/wappi/workspace.tsx`.

## Còn kiểm tra

Coordinator kiểm bốn route trên emulator, gồm biểu đồ Skia thực tế, giao diện sáng và tối, các kịch bản
mock, ảnh chụp, log và giới hạn 40 từ trên màn đầu bản tiếng Việt. Chưa kiểm điện thoại thật.
Lệnh toàn repo `pnpm format:check && pnpm check` chạy cuối đợt theo plan. Task này chưa review và chưa commit.
