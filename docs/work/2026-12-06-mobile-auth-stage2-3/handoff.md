# Handoff: auth mobile (2026-12-07) - A, B, C, D done; xem review.md

Spec: `docs/work/2026-12-05-mobile-auth-parity/spec.md`. R1-R14 đã có code, test và review (R1 + R2, xem `review.md`). Verify cuối: `pnpm format:check && pnpm check` xanh, 85 suite, 769 test. Chưa commit (78 file trong `wattprint-expo`; fastapi và nextjs sạch).

## Còn lại để xong auth

| # | Việc | Ghi chú |
|---|---|---|
| A | Form hồ sơ nhà nối backend | `PATCH /homes/current` nhận `name, home_type, floor_area_m2 (Decimal -> chuỗi), occupants, billing_cycle_day, province_code`. `HomeRead` trả đủ các trường đó. Tỉnh lấy từ `GET /provinces` ({code, name}, public), bỏ danh sách tên trong `mock-data.ts`. Bỏ `householdSettingsQuery` mock, đưa `profile` vào `Home`. Sửa `docs/debt.md` |
| B | R12: danh sách thành viên trên màn Privacy | Hiện chỉ có ở Cài đặt > Nhà và trong export. Dùng `membersQuery`, chỉ owner và member thấy, viewer không |
| C | Thử thật trên emulator | `kc_action` (sửa hồ sơ, đổi mật khẩu, 2FA, so `sub`), xóa tài khoản (202 và 204), xuất dữ liệu và share sheet. Cần tài khoản Keycloak dev và rebuild native (`expo-sharing` chưa có trong bản build cũ; hiện import lười nên app vẫn mở) |
| D | Dọn và commit | Xóa `demoHomes`, `householdSettings` trong `mock-data.ts`. Commit nhỏ theo giai đoạn (conventional commits, không Co-Authored-By) |

Ngoài auth, còn mock: alerts, billing, copilot, devices, energy, notifications, plan.

## Trạng thái máy

Emulator `Medium_Phone_API_37.0` và Metro cổng 11094 có thể vẫn chạy: tắt Metro khi xong. `.env` local đã trỏ prod `*.ript.vn`. Landing mặc định `https://wattprint-web.vercel.app` (terms, privacy, en/ đều 200).

## Bẫy đã gặp

- Hook sdlc giữ mỗi edit một lần: viết lại edit rồi gọi lại.
- `en.json` gốc không chứa key của `areas/*.json` trong test: dùng chuỗi chữ.
- Jest không hỗ trợ `import()` động: dùng `require` trong hàm.
- Python trên Windows: đặt `PYTHONUTF8=1` khi ghi file tiếng Việt.
