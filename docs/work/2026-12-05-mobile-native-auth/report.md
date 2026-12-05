# Report: đăng nhập trình duyệt hệ thống (T1-T5), 2026-12-05

Chưa commit, chưa review. Thiết bị: emulator-5554 (thay Pixel theo coordinator), stack local.

## Đã làm
- T1, T2: `src/lib/auth-client.ts` và `src/lib/auth-client.test.ts` (`access_denied` trả `null`; `preferEphemeralSession` chỉ cho email).
  Code và test do worker trước viết; lượt này không quan sát được bước test đỏ.
- T3: `wattprint-nextjs/apps/keycloak-theme` (main.tsx, `mock.ts`, frame.tsx chỉ comment, README). Jar 04:23 chứa thay đổi, Keycloak khởi động sau đó.
- T5: `README.md`, `docs/client-state.md`, wattprint-fastapi/docs/system/auth/keycloak.md (dòng Login theme), hai file backlog.

## Kết quả lệnh
| Lệnh | Kết quả |
|---|---|
| `pnpm jest src/lib/auth-client.test.ts` | 10/10 |
| eslint hai file auth-client | sạch |
| theme `pnpm lint`, `pnpm typecheck` | sạch |
| `npx expo-doctor` (04:32) | 20/20 |
| `pnpm format:check` (04:44) | FAIL, 7 file |
| `pnpm lint` (04:44) | FAIL, 93 lỗi |
| `pnpm typecheck` (04:44) | FAIL, 23 lỗi; chạy lại vài phút sau: PASS |
| `pnpm jest` (04:44) | FAIL, 23/546 test, 9/64 suite |

Cây làm việc đang được worker khác sửa nên số liệu đổi liên tục (04:34 jest chỉ lỗi `docs-links`, 504/516). Không suite jest nào đang lỗi
là của auth-client. `docs-links` có lỗi ở `docs/client-state.md`: đường dẫn device-states.tsx đã bị việc khác xoá.
Full `format:check && check` vì vậy CHƯA xanh; cần chạy lại khi cây ổn định.

## Đã kiểm trên emulator
- Trang Keycloak sáng và tối theo máy.
- Huỷ bằng nút X và phím Back: về màn đăng nhập, không hiện lỗi.
- Đăng ký tài khoản local `mobile.native.test2@wattprint.local`, link xác minh từ mailpit: app tự nhận phiên.
- Quên mật khẩu cho `mobile.native.test@wattprint.local`: link đặt lại được, app tự nhận phiên.
- Đăng xuất rồi đăng nhập email + mật khẩu: vào app, Settings đúng email.
- Logcat `ReactNativeJS:E`: không có dòng nào. (Có một cảnh báo W "Cannot connect to Expo CLI" lúc 04:35.)

## Chưa kiểm
- `access_denied` thật (chỉ có unit test): local không cấu hình Google, trang Keycloak không có nút huỷ.
- Google: public trả 502 (`auth.wattprint.ptitai.org`).
- iOS (N3), Pixel 8a, theme client `wattprint-web` trên Keycloak thật (chỉ đọc code: điều kiện chỉ khớp `wattprint-mobile`).

## Ghi nhận
- Lần dump UI đã in ra output của agent một mật khẩu tự sinh của tài khoản test local; đã đặt lại mật khẩu khác ngay sau đó. Mật khẩu mới không lưu lại.
- Ngoài phạm vi: nhãn tab và màn mock hiện chữ hỏng (`?ang d?ng`, `Ti?n ?i?n`); link "Chính sách quyền riêng tư" ở màn đăng nhập bị mất chữ "tư".
- keycloak.md dòng Mobile ghi "luôn `kc_idp_hint=google`" trong khi app còn nút email (có từ trước, không sửa).
- Hook báo file vendored `src/components/ui/{progress,actionsheet}` bị đổi: không phải của task này, không khôi phục.
- Emulator đang đăng nhập tài khoản test2, giao diện máy để sáng như lúc đầu. Metro để nguyên cho coordinator.
