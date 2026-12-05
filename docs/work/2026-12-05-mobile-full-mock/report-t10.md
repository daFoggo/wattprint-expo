# Task 10 · Wappi

2026-12-05. Lane L, theo [plan.md](plan.md) và [spec.md](spec.md). Lượt thay thế: lượt trước dừng giữa chừng, lượt này
giữ phần đã viết và hoàn tất.

## Bàn giao

- Mã ở `src/features/copilot` và `src/screens/wappi`: hội thoại mock, 14 loại widget, `replyTo`, `useChat` (chờ 800 ms),
  màn Wappi và các sheet lịch sử, đồng ý, đánh giá, nguồn. Chuỗi ở `src/i18n/locales/areas/wappi.en.json` và
  `src/i18n/locales/areas/wappi.vi.json`. Không có nút mic.
- Sửa trong lượt này: nhãn a11y của ba ô nhập (`InputField` có `aria-label` riêng đè `accessibilityLabel`), kiểu ref của
  ScrollView, hai thuộc tính SVG đã deprecated, vạch đứt ước tính dùng cùng kiểu với `DeviceRow`, thêm `KeyboardAvoidingView`.
- Quyết định cần coordinator biết: khách demo (`viewer`) được hỏi Wappi và quản lý hội thoại của mình. Mã dở trước đó để
  chỉ đọc theo câu chung "viewer ẩn thao tác ghi"; nghiệp vụ 07-NV-01 cho khách demo hỏi và bảng §5 của spec không liệt kê
  Wappi trong phần ẩn.
- Số trong widget là bản chụp chép tay từ mock của devices, energy, plan (feature không import nhau); đổi mock gốc thì
  `src/features/copilot/mock-data.ts` phải đổi theo.

## Kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest src/features/copilot src/screens/wappi` trước khi sửa | 2 test đỏ, 21 đạt |
| cùng lệnh sau khi sửa | 3 suite, 23 test đạt |
| `pnpm exec eslint --max-warnings 0 src/features/copilot src/screens/wappi` | Exit 0 (trước đó 2 lỗi) |
| `pnpm exec prettier --check src/features/copilot src/screens/wappi src/i18n/locales/areas/wappi.*` | Đạt |
| `pnpm exec tsc --noEmit` | Exit 0 |
| `pnpm exec jest src/i18n/areas scripts/boundaries scripts/design-guard scripts/uniwind-guard` | 4 suite, 62 test đạt |

Chưa xác nhận được lượt đỏ ban đầu của các test do lượt trước viết.

## Chưa kiểm

- Không dùng emulator hay điện thoại: chưa so với ảnh duyệt, chưa xem sáng/tối, logcat, đếm chữ trên máy.
- Cần soát trên máy: bàn phím có che ô nhập không (thanh tab native), bốn nút ở đầu màn trên bề ngang 390 dp, vạch đứt
  ước tính, kéo sheet, widget donut và đường.
- So ảnh duyệt: màn có thêm nút lịch sử, chuông, ảnh đại diện, nút nguồn và hai nút đánh giá (theo spec).
- Chưa chạy `pnpm format:check && pnpm check` toàn repo (worker khác đang sửa), `npx expo-doctor`, review. Chưa commit.
