# Mobile ngang web về auth: nghiên cứu (2026-12-05)

Chỉ đọc code và gọi GET vào stack local. Chưa chạy đăng nhập, Google, email, 2FA, xoá tài khoản, chưa đụng emulator.

Viết tắt đường dẫn (tính từ gốc workspace):
`W` = wattprint-nextjs/apps/dashboard · `K` = wattprint-nextjs/packages/auth/src/keycloak · `src/` = trong `wattprint-expo` · `A` = wattprint-fastapi/services/account/account_service · `R` = wattprint-fastapi/keycloak/realm/wattprint-realm.json · ACC = W/app/[locale]/(dashboard)/(pages)/dashboard/settings/account/page.tsx

**Điểm quan trọng nhất:** mobile luôn gửi `kc_idp_hint=google` (`src/lib/auth-client.ts:40`), nên chỉ đăng nhập được bằng Google. Email/mật khẩu, đăng ký, quên mật khẩu không tới được từ app.

## 1. Nghiệp vụ phía web và backend

| # | Nghiệp vụ | Cách làm | Bằng chứng |
|---|---|---|---|
| 1 | Đăng nhập | 2 nút: Google (`kc_idp_hint`) và email (form Keycloak) | W/app/[locale]/(auth)/sign-in/page.tsx:67-68; W/features/auth/actions.ts:50-55 |
| 2 | Đăng ký, quên mật khẩu, xác minh email | Hoàn toàn trên trang Keycloak (theme riêng). `registrationAllowed`, `resetPasswordAllowed`, `verifyEmail`, mật khẩu ≥12 ký tự đủ loại | R:14,17,189,226; wattprint-nextjs/apps/keycloak-theme/src/login/pages/ |
| 3 | Google | IdP `google`, `trustEmail`, liên kết tài khoản trùng phải xác thực lại | R:192-215 |
| 4 | 2FA | Không bắt buộc. Người dùng tự bật qua `kc_action=CONFIGURE_TOTP` | W/features/auth/account.ts:11 |
| 5 | PKCE, state, callback | S256; cookie PKCE riêng cho mỗi `state`, sống 10 phút; lỗi thì về sign-in `?error=oauth` | K/oidc.ts:28,60; K/server.ts:158-186; W/app/auth/callback/route.ts:22-38 |
| 6 | Lưu token | Cookie httpOnly: access, refresh, id | K/cookies.ts:47; K/server.ts:36-60 |
| 7 | Refresh | Proxy refresh khi còn ≤60 giây; refresh token dùng 1 lần; chỉ `invalid_grant` mới xoá phiên | K/proxy.ts:43,118-129; K/oidc.ts:116-130; R:222-223 |
| 8 | Hết phiên | Access 15 phút, SSO idle 30 ngày, tối đa 90 ngày. API trả 401 thì qua `/auth/expired`, chặn gọi cross-site | R:18,217-218; W/lib/http.ts:77,102; W/app/auth/expired/route.ts:26-31 |
| 9 | Đăng xuất | RP-initiated logout bằng `id_token_hint`, kết thúc phiên SSO, về sign-in | W/features/auth/actions.ts:147-158; K/oidc.ts:191-200 |
| 10 | `/me`, đồng bộ tên | Backend tạo hoặc tìm theo `sub`, cập nhật `full_name` từ claim; hồ sơ mời chỉ được nhận khi email đã xác minh. Web hiển thị tên từ token | A/services/user.py:23-39; ACC:54 |
| 11 | Kiểm token | `aud=wattprint-api`, `typ=Bearer`, `azp` thuộc `wattprint-mobile,wattprint-web` | A/services/token.py:20,25; A/settings.py:25 |
| 12 | Demo khách | Public `GET /demo/homes`. `POST .../guest` cần `X-Demo-Secret` = secret của client web, trả token của client web (password grant); sống 24 giờ, 20/phút, 5/phút/khách, tối đa 500 | A/services/demo.py:39,47-50,208,309; A/routes/demo.py:16-32 |
| 13 | Xem demo khi đã đăng nhập | `POST /demo/homes/{key}/view`, vai trò `viewer`; thành viên nhà thật bị 409 | A/routes/demo.py:21; W/features/auth/actions.ts:94-115 |
| 14 | Onboarding, lời mời | Chưa có nhà: nhập mã mời hoặc chọn nhà demo. Guest không được gia nhập | W/app/[locale]/(dashboard)/_components/no-home.tsx:28,35; W/features/home/actions.ts:61-83; A/routes/home.py:27; A/services/members.py:60 |
| 15 | Account | Sửa hồ sơ, mật khẩu, 2FA qua `kc_action`; link Account Console (phiên, thiết bị); theme, ngôn ngữ; đăng xuất; xoá. Guest bị ẩn phần sửa và bảo mật | ACC:55,77,94,101,124,140-149; W/features/auth/actions.ts:59-65 |
| 16 | Xoá tài khoản | `DELETE /users/me`: 204 hoặc 202 (saga). Lỗi `home_has_members`, `account_deleting`, `account_delete_unavailable`; xong thì xoá phiên | A/routes/user.py:80; W/features/auth/actions.ts:122-145 |
| 17 | Privacy | Consent, log gửi ra ngoài, mức dữ liệu AI, bảng lưu trữ, xoá lịch sử, thành viên | W/features/privacy/server.ts:23-87 |
| 18 | Export | Gom JSON ở server Next (không có API export); thiếu nguồn (`X-Missing-Services`) thì hỏng cả lần xuất | W/features/privacy/server.ts:92-114; W/app/dashboard/settings/privacy/export/route.ts:18-24 |
| 19 | Phân quyền, chỉ đọc | Role từ token (`admin/editor/customer`, ai cũng có `account:view`); quyền thật do backend theo home role; `viewer` chỉ đọc, UI ẩn thao tác | wattprint-nextjs/packages/auth/src/permissions.ts; A/services/members.py:119-120; W/app/[locale]/(dashboard)/(pages)/dashboard/alerts/page.tsx:106-107 |
| 20 | Locale, theme sang Keycloak | Locale: `ui_locales`. Theme: **không truyền**, trang Keycloak luôn tối | K/oidc.ts:63; wattprint-nextjs/apps/keycloak-theme/src/login/components/frame.tsx:22 |

## 2. Mobile hiện có

| Phần | Nội dung | Bằng chứng |
|---|---|---|
| Đăng nhập | `expo-auth-session`, PKCE, client public `wattprint-mobile`, `prompt=login`, ép Google. `state` do thư viện kiểm | `src/lib/auth-client.ts:17,31-49`; wattprint-expo/node_modules/expo-auth-session/src/AuthRequest.ts:197-206 |
| Đổi code | Đổi token, gọi `/users/me`; lỗi thì thu hồi, không để nửa phiên | `src/lib/auth-service.ts:146-190` |
| Lưu token | Refresh trong SecureStore, access chỉ trong RAM, không giữ id token | `src/lib/auth-client.ts:12-14`; `src/lib/auth-token.ts` |
| Refresh | Single-flight, giữ token xoay vòng khi ghi lỗi, offline không đăng xuất | `src/lib/auth-service.ts:97,212-243`; `src/lib/http.ts:65-149` |
| Khởi động, hết phiên | Có token lưu là vào app; `invalid_grant` thì đăng xuất | `src/lib/session.ts:47-82`; `src/hooks/use-session-gate.ts` |
| Đăng xuất | Dọn cục bộ trước, rồi POST end-session bằng refresh token (đóng phiên Keycloak) | `src/lib/session.ts:35-39`; `src/lib/auth-service.ts:140,250` |
| Hồ sơ | `ProfileCard`: tên, email từ `/users/me` | `src/features/profile/components/profile-card.tsx` |
| Settings | Hồ sơ, theme, đăng xuất, cùng 2 nút thử (SecureStore, modal) | `src/screens/settings/index.tsx:45-100` |
| Route | `(auth)/sign-in`, `+native-intent` bỏ qua `<scheme>://auth`, guard ở root | `src/app/_layout.tsx`; `src/lib/auth-redirect.ts` |
| Lỗi | Map 409 thành `emailTaken`, 403 `Inactive user` | `src/features/auth/auth-error.ts:10-11` |
| Ngôn ngữ | Theo thiết bị lúc khởi động | `src/i18n/index.ts:22` |
| Môi trường | Mặc định stack public; có `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_KEYCLOAK_URL` | `src/env.ts:7-14` |

**Test đang có** (`src/`): `auth-service` 21, `session` 23, `http` 28, `auth-token` 10, `use-session-gate` 10, `auth-client` 4, `legacy-auth-storage` 4, `auth-mutations` 4, `sign-in` 4, `settings` 4, `auth-store` 3, `auth-redirect` 2, `storage` 1, `profile-card` 1, thêm `auth-error`. Chưa chạy lại trong lần này. Chưa thấy test nào khẳng định tham số `AuthRequest` kiểu `kc_idp_hint`, `ui_locales`.

## 3. Đối chiếu

"Realm/BE" = có cần đổi realm Keycloak hoặc backend không.

| Nghiệp vụ | Mobile | Việc cần làm | Realm/BE | Rủi ro bảo mật, lưu ý |
|---|---|---|---|---|
| Google | Đủ | Giữ, tách thành nút riêng | Không | Sau đăng xuất, phiên Google trong trình duyệt hệ thống vẫn còn (chưa thử `prompt=login` có buộc chọn lại không) |
| Email + mật khẩu | **Thiếu** | Nút thứ hai, không gửi `kc_idp_hint` | Không | Không làm form mật khẩu native |
| Đăng ký, quên mật khẩu, xác minh email | **Thiếu** (do ép Google) | Có ngay khi thêm nút email | Không | Link trong email mở ở trình duyệt mặc định, có thể không quay về app; phải thử trên máy |
| PKCE, state, callback | Đủ | Không | Không (đã GET: `wattprint://auth`, `wattprint-dev://auth` trả 200, `exp://` trả 400) | Custom scheme có thể bị app khác đăng ký trùng; PKCE chặn đổi code |
| Lưu, refresh, offline | Đủ (khác web: SecureStore) | Không | Không | Tốt |
| Hết phiên | Gần đủ | 401 ổn; 403/409 giữa phiên chỉ hiện lỗi | Không | Web cũng chỉ xử lý 401 |
| Đăng xuất | Đủ (khác cách) | Không | Không | Offline thì phiên Keycloak còn sống, token cục bộ đã mất |
| Lỗi đăng nhập | **Sai** | 409 phải đọc `code`: `account_deleting` đang bị báo "email thuộc tài khoản khác" (`src/features/auth/auth-error.ts:10`; A/routes/internal.py:73-80) | Không | Thông báo sai |
| Locale sang Keycloak | **Thiếu** | `extraParams.ui_locales = i18n.language` | Không | |
| Theme sang Keycloak | Ngang web (không truyền) | Không | Không | |
| `/me`, đồng bộ tên | Đủ | Sau `UPDATE_PROFILE`: refresh token rồi gọi lại `/me` | Không | |
| Sửa tên, mật khẩu, 2FA | **Thiếu** | `AuthRequest` với `kc_action`, không `prompt=login`; xử lý `kc_action_status` (success, cancelled, error); đổi code mới; ẩn cho guest | Không (đã GET `kc_action` với client mobile: 200) | Trình duyệt có thể đang giữ phiên của người khác: phải so `sub` trước khi nhận token mới |
| Phiên, thiết bị | **Thiếu** | Mở `<issuer>/account/` | Không | Cần phiên Keycloak trong trình duyệt; theme account vẫn mặc định |
| Xoá tài khoản | **Thiếu** | Dialog xác nhận, `DELETE /users/me`, xử lý 202/204 và 3 mã lỗi, rồi `signOutAndClear` | Không | Nên đăng nhập lại trước khi xoá (web cũng không làm) |
| Consent, log gửi ra ngoài | **Thiếu** | Màn Privacy | Không | `apiClient` không trả header nên chưa đọc được `X-Missing-Services` |
| Mức AI, xoá lịch sử, thành viên | **Thiếu** | Màn Privacy, phân theo home role | Không | Thao tác xoá cần xác nhận; ngày rỗng không được thành "xoá hết" |
| Export | **Thiếu** | Gom ở app theo `fetchMyData`, chia sẻ tệp (có thể cần thêm `expo-file-system`, `expo-sharing`) | Không bắt buộc | Tệp dữ liệu cá nhân nằm lại trong cache: xoá sau khi chia sẻ |
| Mã mời, chưa có nhà | **Thiếu** | Màn NoHome: `POST /homes/invites/accept` | Không | |
| Xem demo khi đã đăng nhập | **Thiếu** | `GET /demo/homes`, `POST .../view` | Không | |
| Demo khách (chưa đăng nhập) | **Thiếu** | Không làm được với backend hiện tại | **Có**: cần đường cấp token cho `wattprint-mobile` không dùng secret | **Cao.** Không nhúng secret web vào app. Mở endpoint không secret thì bị tạo tài khoản hàng loạt; bật password grant cho client public làm yếu realm |
| Chỉ đọc, phân quyền | **Thiếu** (chưa đọc home role; năng lượng, thiết bị đang là mock) | Đọc `role` từ `GET /homes/current`, ẩn thao tác khi `viewer` | Không | Backend vẫn là chốt chặn |
| Link điều khoản, quyền riêng tư ở sign-in | **Thiếu** | Mở trang landing | Không | Store thường yêu cầu, cùng với xoá tài khoản trong app |

## 4. Kiểm lại README module 01 ở workspace (docs/business/01-tai-khoan-xac-thuc/README.md)

| Chỗ | Vấn đề |
|---|---|
| Dòng 86 | **Sai:** nói đăng ký, reset là màn Keycloak mở được từ Expo và "lựa chọn Google nằm ở Keycloak". Thực tế app ép Google (`src/lib/auth-client.ts:39-40`) |
| Dòng 72 (01-MH-07) | Thiếu: không ghi chỉ có Google |
| Bảng Expo | Thiếu: 409 `account_deleting` bị map sai; thiếu `ui_locales`; thiếu mã mời và home role |
| 01-NV-01..11 | Mã mời/onboarding không nằm trong module này; theme Keycloak luôn tối không được ghi |
| Khác | Phần đã đối chiếu (quota demo, kiểm token, xoá tài khoản, export) khớp code. Chưa audit: consent theo phiên bản, saga chi tiết, hai sơ đồ |

Ngoài phạm vi, ghi để biết:
- R:100 mô tả "no client of this realm has [password grant]" nhưng `wattprint-web` bật `directAccessGrantsEnabled` (R:115).
- Lúc kiểm tra, `auth.wattprint.ptitai.org` và `api.wattprint.ptitai.org` đều trả 502; đây là URL mặc định của app (`src/env.ts`). Stack local 21093/21095 chạy được, `/users/me` không token trả 401.

## 5. Câu hỏi cần người dùng quyết

1. **Demo khách trên mobile:** (a) bỏ, chỉ cho "xem nhà demo" sau khi đăng nhập (đề xuất, không đổi gì); (b) đổi backend + realm để cấp phiên khách cho mobile.
2. **Màn đăng nhập:** 2 nút như web, form vẫn ở Keycloak (đề xuất)? "Y hệt" có đòi form native không (cần password grant, không nên)?
3. **Phạm vi "phần auth":** gồm cả Privacy (consent, mức AI, xoá lịch sử, export) và thành viên/mã mời, hay chỉ đăng nhập + Account (đổi hồ sơ, bảo mật, xoá)?
4. **Ngôn ngữ trong app:** web cho đổi ngôn ngữ, mobile theo thiết bị. Có cần nút đổi (cả sign-in và Settings)?
5. **Hai nút thử trong Settings** (SecureStore, modal mẫu): xoá khi làm màn Account?
