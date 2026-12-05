# Báo cáo đợt 1 (R1-R5), worker J

Base: HEAD e44ffca, snapshot e53b8b24070cc5e7a90b376a23a2b862e3401c84. Chưa commit, chưa review, không đổi realm/backend.

## File đã đổi

- Code: src/lib/auth-service.ts, src/lib/auth-client.ts, src/features/auth/auth-error.ts, src/features/auth/hooks/use-sign-in.ts,
  src/stores/preferences-store.ts, src/i18n/index.ts, src/i18n/locales/en.json, src/i18n/locales/vi.json, src/env.ts,
  src/screens/auth/sign-in.tsx, src/screens/settings/index.tsx, src/components/action-icons.tsx,
  src/components/language-switch.tsx (mới), assets/images/google.svg (mới)
- Test: auth-client, auth-error, auth-mutations, preferences-store, i18n index, env, sign-in, settings
- Docs: README.md, .env.example, docs/client-state.md, docs/data-fetching.md, plan-stage1.md, file này
- Thay đổi cũ chưa commit (.claude, AGENTS.md, scripts/docs-links.test.ts) giữ nguyên

## Từng R đã kiểm bằng gì

| R | Jest | emulator-5554 (app trỏ localhost:21093 và :21095) |
|---|---|---|
| R1 hai nút | auth-client, auth-mutations, sign-in | Đăng nhập email trọn vòng về app, vào Home; Settings hiện đúng hồ sơ; phiên còn sau khi mở lại app. Trang Keycloak có "Forgot Password?", "Register" (chưa làm hai luồng đó). Google đi tới Google, trả 400 redirect_uri_mismatch |
| R2 ui_locales | auth-client | Trang Keycloak đúng theo app ở cả en và vi |
| R3 account_deleting | auth-error | **Chưa kiểm.** Muốn tạo trạng thái đang xoá phải sửa DB hoặc dừng service của stack, tôi không làm |
| R4 đổi ngôn ngữ | preferences-store, i18n, sign-in, settings | Sign-in và Settings đều đổi được; Settings, tab, Home đổi theo; giữ sau khi mở lại app |
| R5 link pháp lý | sign-in, env | Điều khoản (vi) mở wattprint.ptitai.org, trang trả 502. Privacy và đường /en trên máy chưa thử |

Tài khoản đã dùng: refit.house2.member@wattprint.local (tài khoản seed trong services/core/scripts/demo_homes.toml của backend,
mật khẩu là DEMO_PASSWORD trong .env local, không in ra). Không tạo tài khoản mới. App trên emulator đang đăng nhập tài khoản này, tiếng Việt.

Sửa thêm khi kiểm: language-switch bỏ size="sm" để cùng cỡ với nút giao diện. plan-backend.md: bỏ backtick quanh đường dẫn của backend.

## Kết quả lệnh (lần cuối)

pnpm format:check (exit 0): "All matched files use Prettier code style!"

pnpm check (exit 0):

    Test Suites: 60 passed, 60 total
    Tests:       535 passed, 535 total

## Chưa kiểm và lưu ý

- Chưa review. Chưa thử theme sáng, điện thoại thật, expo-doctor, đăng xuất rồi đăng nhập lại.
- Metro: đã dừng bản cũ (không nhận file mới) và bản tạm 11096. Bản mới chạy ở 11094, terminal Orca "Metro 11094" (giữ mở), file watching đã thử được.
- Logcat không có dòng E. Cảnh báo W '"" is not a valid color or brush' còn đó: ở sign-in nó mất khi bỏ icon mail.
- Icon tự tạo (mail, làm mới, đăng xuất) bị tô đặc thay vì nét; làm mới và đăng xuất trông méo. Nằm ở cơ chế icon trong components/ui (vendored), tôi chưa sửa.
- Google trên stack local: redirect URI chưa đăng ký ở Google OAuth client (suy ra từ mã lỗi).
- Mặc định mới EXPO_PUBLIC_LANDING_URL = https://wattprint.ptitai.org (suy ra từ cấu hình nginx).

## Sửa theo review R1

Phần này thay các ghi chú cũ về icon vẽ đặc và cảnh báo màu.

| Lỗi | Sửa | Đã kiểm |
|---|---|---|
| Icon mail, refresh, sign-out vẽ đặc, log cảnh báo màu | Path khai báo fill none và stroke currentColor; không đụng gluestack icon. Nguyên nhân: createIcon ghi đè Path thiếu hai thuộc tính (fill currentColor, stroke rỗng) | emulator-5554: ba icon vẽ nét; logcat không có "valid color or brush", không có dòng E hay W của ReactNativeJS. Icon retry dùng chung path với refresh, chưa nhìn trên máy |
| Logo Google dùng style inline | withUniwind(Image), size-5 | Nhìn trên sign-in |
| Lỗi openBrowserAsync bị bỏ | catch, hiện thông báo (khoá auth.errors.openPage, en và vi) dưới hai link | Test mới đỏ trước, xanh sau; chưa tái hiện trên máy |

Sau khi kiểm, đã đăng nhập lại bằng tài khoản seed.
