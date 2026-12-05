# Báo cáo Task 11 · Cài đặt và Không có nhà

Ngày 2026-12-05. Lane L, theo [plan](plan.md) và [spec](spec.md). Worker trước dừng giữa chừng (hết credit);
lượt này tiếp tục từ code dở, theo xác nhận của coordinator.

## Kết quả

- Hub, Nhà, Tài khoản, Thông báo trong `src/screens/settings` và `src/screens/no-home/index.tsx`: giữ code của lượt trước.
- Làm mới: `src/screens/settings/privacy.tsx`, `src/screens/settings/privacy-erase.tsx`,
  `src/screens/settings/privacy-log.tsx`, `src/features/privacy`, chuỗi en và vi của sáu area.
- Sửa: ba ô nhập dùng `aria-label` (nhãn mặc định của `InputField` đè `accessibilityLabel`); bỏ `fetchQuery` đã deprecated.
- Xoá lịch sử nhập ngày dạng YYYY-MM-DD (không dùng DateTimePicker alpha). Xuất dữ liệu chỉ hiện dòng "chưa tạo tệp".
- Switch Wappi đổi thẳng `wappiConsent`, không hỏi xác nhận như web.

## Kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/settings src/i18n src/features/household src/screens/mock-consistency` cùng guard design, uniwind, boundaries | 10 suite, 91 test đạt. Jest báo không thoát sau 1 giây. |
| `pnpm exec jest --runInBand src/screens/settings` sau lần sửa cuối | 3 suite (gồm settings-dev), 19 test đạt. |
| `pnpm exec eslint --max-warnings 0` trên các thư mục của task | Đạt sau lần sửa cuối. |
| `pnpm exec prettier --check` trên các thư mục của task | Đạt. |
| `pnpm exec tsc --noEmit` | Exit 0. |

Hai test mới cho Xoá lịch sử (ngày sai, khách demo) được viết sau code, chưa thấy chạy đỏ.

## Chưa kiểm, còn mở

- Không dùng emulator và điện thoại: chưa kiểm giao diện sáng/tối, ảnh, logcat, sheet, bàn phím, cỡ chữ lớn, số từ.
- Chưa chạy `pnpm check` toàn repo, `npx expo-doctor`; chưa review, chưa commit.
- Tab Đang dùng trả thẳng `NoHome` (`src/screens/now/index.tsx`): không có `HeaderActions` nên không vào được Cài đặt,
  và không cuộn được. File thuộc Task 4; task 12 cần xử lý.
