# Task 9 · Cảnh báo

2026-12-05. Expo SDK 58, React Native 0.88, TanStack Query 5. Lane L.
[Kế hoạch đã duyệt](plan.md) · [Đặc tả](spec.md)

## Bàn giao

- Danh sách dùng icon theo loại, thời gian từ `MOCK_NOW` và chấm chưa xem. Mở chi tiết cập nhật cache
  dùng chung với chuông. Sheet có nút mở thiết bị và phản hồi Đúng/Sai cho cảnh báo bất thường.
- Mục Đang theo dõi có nhãn Gián đoạn và xác nhận trước khi huỷ. Danh sách cảnh báo rỗng có lối sang Wappi.
- Form chọn sẵn thiết bị từ tham số route khi ID hợp lệ. Mẫu công suất dùng W, các mẫu còn lại dùng kWh.
  Form nhận dấu chấm hoặc phẩy thập phân và chặn ngưỡng trống, sai định dạng hoặc không dương.
- Quyền khách ẩn thao tác ghi, kể cả khi mở thẳng form. Dữ liệu theo ngày chỉ có mẫu Ngày và Kỳ.
  Hai màn dùng trạng thái chung cho tải, lỗi, mất mạng và không có nhà.
- Đếm tĩnh ba hàng cảnh báo tiếng Việt trong fixture, kể cả thời gian. Số từ lần lượt là 11, 10 và 9.

## Kết quả lệnh

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/alerts/alerts.test.tsx` trước triển khai | 13 ca đỏ vì màn chỗ giữ thiếu danh sách và form. Ca khách mở thẳng form đã qua. |
| `pnpm exec jest --runInBand src/screens/alerts src/features/alerts src/screens/app-header/header-actions.test.tsx src/i18n/areas.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts scripts/boundaries.test.ts` | 6 suite, 79 test đạt. Có kiểm chấm chuông tắt khi mở cảnh báo chưa xem cuối cùng. |
| `pnpm exec eslint --max-warnings 0 src/screens/alerts src/features/alerts/components src/features/alerts/hooks` | Mã thoát 0. |
| `pnpm exec prettier --check src/screens/alerts src/features/alerts/components src/features/alerts/hooks src/i18n/locales/areas/alerts.en.json src/i18n/locales/areas/alerts.vi.json` | Mã thoát 0. |
| `pnpm exec tsc --noEmit` | Mã thoát 1. Lỗi ngoài Task 9 nằm trong `src/features/copilot/replies.ts`, `src/screens/plan/plan-builder.tsx`, `src/screens/plan/plan.test.tsx`, `src/screens/stats/stats.test.tsx`, `src/screens/wappi/index.tsx` và `src/screens/wappi/wappi.test.tsx`. |
| `npx expo-doctor` | 20/20 kiểm tra đạt. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t report-t9.md` | 1 test đạt. |

## Còn kiểm tra

- Coordinator kiểm route, form sheet Android, theme sáng/tối, ảnh, log và số từ trên màn render. Kiểm toàn repo
  theo plan chạy cuối đợt C. Task 9 chưa commit và chưa review.
- Các thao tác ghi sửa cache theo giao diện của Task 2. Query chung vẫn đọc lại fixture khi refetch,
  nên refetch sau khi cache cũ có thể ghi đè thay đổi mock. Ngưỡng đã nhập được giữ trong nhãn theo dõi,
  theo cấu trúc Watch hiện có.
