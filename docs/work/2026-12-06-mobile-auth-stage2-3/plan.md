# Plan đợt 2 và 3 (R6-R14)

Lane L. Spec đã duyệt: `../2026-12-05-mobile-auth-parity/spec.md` (R6-R14, thiết kế demo khách). Backend khách demo đã xong và đã kiểm live
(`../2026-12-05-mobile-auth-parity/plan-backend.md`, hợp đồng 3 endpoint). Người dùng giao toàn quyền ("làm đến hết"): mỗi artifact coi là đã duyệt.
Base: HEAD `8c0d4f9` (cây sạch). Build inline, test đỏ trước cho logic mới. Không commit.

**Goal:** mobile làm được mọi nghiệp vụ auth của web trên backend thật; phần dữ liệu khác giữ mock.
**Tech:** expo-auth-session, TanStack Query, zod, jest (`pnpm check`). Standards: rule `auth`, `state`, `ui`; `docs/design-system.md`.

## Global constraints

- Không secret trong app, không form mật khẩu native, không đổi realm.
- Chuỗi en + vi (`src/i18n/locales`). Ít chữ, một hành động chính mỗi màn (feedback Sense-style).
- Query mock của tính năng khác (energy, billing, devices...) không đụng; chỉ household, privacy, account chuyển sang API thật.
- Mock scenario `noHome/viewer/daily` là công cụ dev: giữ cho các màn khác; home/privacy thật không đọc scenario.

## Review Focus

1. `kc_action` mở trong trình duyệt đang giữ phiên của người khác: `sub` khác thì bỏ token mới, không ghi đè phiên.
2. Refresh/logout guest không bao giờ gửi refresh token của tài khoản thật tới `/demo/guest/*` và ngược lại.
3. Xoá tài khoản 202 (đang chạy nền) khác 204: không đăng xuất nửa chừng, không báo thành công giả.
4. Export thiếu nguồn (`X-Missing-Services`) hoặc một request lỗi: cả lần xuất hỏng, không ghi tệp thiếu.
5. Viewer/guest: mọi thao tác ghi bị ẩn và backend 403 cũng được xử lý, không crash.

## Task

| # | File | Việc | Test chứng minh |
|---|---|---|---|
| T1 R6 | `src/lib/auth-service.ts`, `auth-client.ts`, `src/features/auth/hooks/use-account-action.ts` (mới) | `authService.runAction(action: 'UPDATE_PROFILE'\|'UPDATE_PASSWORD'\|'CONFIGURE_TOTP')`: AuthRequest có `kc_action`, không `prompt=login`; đọc `kc_action_status`; đổi code; so `sub` của token mới với phiên hiện tại, khác thì không ghi; ghi refresh mới, làm mới `/users/me` | auth-service (success, cancelled, sub khác, error), auth-client (không prompt=login) |
| T2 R7 | `src/screens/settings/account.tsx` | hàng "Phiên và thiết bị" mở `<issuer>/account/` bằng `openBrowserAsync`; 3 hàng còn lại gọi `runAction`; ẩn với guest/viewer | settings |
| T3 R8 | `src/features/profile/api.ts`, `hooks/use-delete-account.ts`, `account.tsx` | `DELETE /users/me`: 204 và 202 đều `signOutAndClear`; 409 `home_has_members`, `account_deleting`, 503 `account_delete_unavailable` có thông báo riêng | profile api/hook, settings |
| T4 R9 R10 | `src/features/household/{api,queries,schemas}.ts`, `components/join-home.tsx`, `demo-home-picker.tsx`, `src/features/household/hooks/*` | `GET /homes/current` thật (404 no_home -> `null`), `POST /homes/invites/accept`, `GET /demo/homes` + `POST /demo/homes/{key}/view` (đã đăng nhập); role `viewer` ẩn ghi; map snake_case sang schema app | household api/queries, join-home, picker |
| T5 R11 R14 | `src/lib/auth-service.ts` (`guest` option), `src/lib/session.ts`, `src/stores/auth-store.ts`, `src/screens/auth/sign-in.tsx` | `signInGuest(homeKey)` gọi `POST /demo/homes/{key}/guest/mobile`, lưu cờ guest cạnh refresh token; refresh/logout đổi URL sang `/demo/guest/refresh` và `/demo/guest/logout` (body form, 400 `invalid_grant` = hết phiên, 503 giữ phiên); sign-in có "Xem nhà demo"; guest ẩn sửa hồ sơ, bảo mật, mã mời; header hiện nhà demo đang xem + đổi nhà | auth-service guest, session, sign-in |
| T6 R12 | `src/features/privacy/{api,queries,schemas}.ts`, `src/screens/settings/privacy*.tsx` | consent (`/users/me/consents`), log gửi ra ngoài (`/users/me/outbound`), mức AI (`PATCH /homes/current`), bảng lưu trữ (`/homes/current/privacy`), xoá lịch sử (`DELETE /homes/current/history`), thành viên; theo home role | privacy api/queries, settings |
| T7 R13 | `src/features/privacy/export.ts`, `privacy.tsx` | gom JSON như web (`fetchMyData`), outbound có `X-Missing-Services` thì lỗi; ghi tệp tạm, `Sharing.shareAsync`, xoá tệp | export |
| T8 | docs, `.env.example`, `README.md`, `docs/client-state.md`, `docs/data-fetching.md`, `wattprint-base` | cập nhật theo code | docs-links |

Thứ tự: T1, T2, T3, T4, T5, T6, T7, T8. Chạy file test bị đụng sau mỗi task; `pnpm format:check && pnpm check` một lần cuối, rồi kiểm tay trên emulator + R1 review.

## Rủi ro

- Shape API thật khác schema mock: đọc route và schema backend trước khi viết zod (`wattprint-fastapi/services/account`).
- `expo-sharing`/`expo-file-system` có thể chưa cài: kiểm `package.json`, cài bằng `npx expo install`.
