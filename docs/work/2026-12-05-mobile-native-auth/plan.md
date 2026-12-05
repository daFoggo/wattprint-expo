# Plan: đăng nhập trình duyệt hệ thống, tinh chỉnh

Spec: `spec.md`. Làm inline, theo thứ tự; mỗi task chạy test của file bị đụng, full `pnpm format:check && pnpm check` một lần ở cuối.
Không commit khi người dùng chưa bảo.

## T1. Huỷ ở Keycloak hoặc Google không phải lỗi (N4)

- Test trước, `src/lib/auth-client.test.ts`: `promptAsync` trả `{ type: 'error', params: { error: 'access_denied' } }` thì
  `promptLogin` trả `null`; mã khác (ví dụ `server_error`) vẫn ném.
- Sửa `src/lib/auth-client.ts`, trong `promptLogin`: trước nhánh `result.type === 'error'`, trả `null` khi
  `result.params.error === 'access_denied'`.
- Chạy: `pnpm jest src/lib/auth-client.test.ts`.

## T2. iOS: phiên riêng tư cho nút email (N3)

- Test trước: `promptAsync` nhận `{ preferEphemeralSession: true }` khi không có provider, và không nhận khi provider là `google`.
- Sửa `promptLogin`: `request.promptAsync(oidcEndpoints(issuer), { preferEphemeralSession: !provider })`. Tuỳ chọn này
  chỉ có tác dụng trên iOS (Expo docs), Android bỏ qua.
- Comment một dòng: vì sao Google giữ cookie.
- Chạy: `pnpm jest src/lib/auth-client.test.ts`.

## T3. Theme Keycloak sáng/tối cho mobile (N5), repo wattprint-nextjs

- `apps/keycloak-theme`: khi `kcContext.client.clientId === 'wattprint-mobile'` và `matchMedia('(prefers-color-scheme: light)')`
  khớp, bỏ class `dark` trên `document.documentElement` (đặt ở KcPage.tsx hoặc main.tsx, đọc code trước).
  Nền viết sẵn trong `index.html`: đổi sang CSS theo `prefers-color-scheme` nếu chớp tối khó chịu.
- Kiểm trong repo đó: lint, typecheck, Storybook hoặc mock.ts nếu có cho cả hai client.
- Build `pnpm --filter keycloak-theme build:jar`, chép jar vào wattprint-fastapi keycloak/providers/, khởi động lại container
  `keycloak` local (hỏi coordinator trước khi đụng stack).

## T4. Kiểm trên Pixel 8a (`3C081JEKB17021`)

App trỏ stack local (`adb reverse` 11094, 21093, 21095), `npx expo start --dev-client` (không cần rebuild).

| Kiểm | Mong đợi |
|---|---|
| Email: đăng nhập tài khoản seed | về Home, Settings đúng hồ sơ |
| Email: đăng ký tài khoản mới, mở mail ở mailpit (21099) | link xác minh chạy; ghi lại app có nhận lại phiên hay không |
| Quên mật khẩu | mail tới mailpit, đặt lại được |
| Huỷ: bấm X của Custom Tab; bấm huỷ trên trang Keycloak/Google | không hiện lỗi, nút hết bận |
| Theme máy sáng và tối | trang Keycloak theo máy |
| Google trên stack public (nếu public không 502) | về Home |
| Logcat `ReactNativeJS:V *:S` | không có dòng `E` |

iOS: không có máy, ghi "chưa kiểm" cho N3.

## T5. Docs (N6) và kết thúc

- `docs/client-state.md`, `README.md`: quyết định và link tới `docs/work/2026-12-05-mobile-native-auth/research.md`.
- wattprint-fastapi/docs/system/auth/keycloak.md: dòng Login theme ghi sáng/tối cho mobile.
- Backlog: Sign in with Apple trước khi phát hành iOS; Google native khi nâng Keycloak ≥ 26.6.
- Chạy `pnpm format:check && pnpm check`, `npx expo-doctor`; dừng Metro; viết report.md cùng thư mục với output thật.
- Review theo sdlc (`sdlc:reviewer`, R1 Opus).
