# Task 6 · Kế hoạch

Ngày 2026-12-05. Lane L, theo [plan](plan.md) và [spec](spec.md). Worker trước dừng giữa chừng; lượt này soát mã so với plan, sửa
lỗi kiểu trong `src/screens/plan/plan.test.tsx`, chạy kiểm tra. Chưa commit, chưa review.

## Có gì

- `useStartPlan`, `useStopPlan` trong `src/features/plan/hooks/use-plan-mutations.ts`, ghi giả vào cache.
- Màn Lập, Đang chạy, Lịch sử, Bản ghi trong `src/screens/plan`; chuỗi en/vi trong `src/i18n/locales/areas/plan.vi.json`.
  Không tạo thư mục components trong feature: chưa cần.

## Kết quả lệnh

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/plan src/features/plan src/i18n/areas.test.ts` kèm ba guard trong `scripts` (boundaries, design, uniwind) | 5 suite, 69 test đạt (trước khi sửa dòng kiểu trong test) |
| `pnpm exec jest --runInBand src/screens/plan src/screens/mock-consistency.test.ts` sau khi sửa | đạt |
| `pnpm exec eslint --max-warnings 0` và `pnpm exec prettier --check` trên file Task 6 | đạt |
| `pnpm exec tsc --noEmit` | không lỗi ở file Task 6; còn lỗi ở `src/screens/wappi/workspace.tsx` (worker khác) |

Lượt này không viết logic mới nên không có lần chạy đỏ; chưa xác nhận được lần đỏ của worker trước.

## Giới hạn

- Bản ghi mẫu tháng 10 và 11 không có việc đã chọn và thiết bị: `planRecordSchema` của Task 2 không có hai trường này. Chỉ kế hoạch
  dừng trong app mới hiện. Cần coordinator quyết có mở schema không.
- Ghi giả giữ bằng query defaults `staleTime: Infinity`, mất khi tải lại app.
- Số từ màn Lập (bản vi), đếm tay từ chuỗi: khoảng 39 khi chưa chọn, khoảng 41 khi chọn sẵn một việc (mốc 40).

## Chưa kiểm

Emulator và điện thoại thật (theo phân công): giao diện sáng/tối, đường biểu đồ Skia, sheet chọn ngày, giữ để dừng, logcat.
Trạng thái loading, error, noHome, empty của màn Kế hoạch chưa có test riêng. Chưa chạy `pnpm check` toàn repo và `npx expo-doctor`.
