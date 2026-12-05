# Đăng nhập Google và email native trên mobile: nghiên cứu (2026-12-05)

Chỉ đọc code, realm, tài liệu và gọi GET vào stack local. Không sửa code, realm, stack; chưa chạy thử phương án nào trên máy.
Ký hiệu: **[kiểm]** = đã đọc tài liệu chính thức hoặc chạy lệnh; **[đoán]** = suy luận, chưa kiểm.

## Kết luận trước

**Khuyến nghị: giữ đăng nhập qua trình duyệt hệ thống (Custom Tabs, ASWebAuthenticationSession), làm cho nó gần native nhất có thể:**
màn sign-in native trong app (đã có: nút Google và nút email), Google đi thẳng sang Google bằng `kc_idp_hint`, theme Keycloak
theo sáng/tối của máy, tinh chỉnh tham số trình duyệt, xử lý lỗi và huỷ gọn. Spec: `spec.md`, plan: `plan.md`.

Nói thẳng:

- **Form email/mật khẩu native là kém an toàn và trái chuẩn.** Cách duy nhất với Keycloak là password grant (ROPC).
  RFC 9700 §2.4: "The resource owner password credentials grant [RFC6749] MUST NOT be used" **[kiểm]**. Làm vậy còn mất
  đăng ký, quên mật khẩu, xác minh email trong luồng (xem bảng). Tôi không đề xuất.
- **Google native (bottom sheet Credential Manager) làm được, nhưng không phải bây giờ.** Keycloak đang chạy là 26.2.5. Đổi
  Google ID token lấy token Keycloak trên bản này chỉ có token exchange V1 (preview, deprecated, sẽ bị gỡ). Đường chuẩn
  (JWT Authorization Grant) cần nâng lên ≥ 26.6, chỉ cho client confidential (tức phải qua backend giữ secret), **không trả
  refresh token** và chỉ nhận người dùng đã liên kết Google từ trước. Trên iOS, SDK Google vẫn mở trang web. Lợi ích chỉ ở
  Android, cho người đã từng đăng nhập; chi phí và rủi ro lớn hơn nhiều.
- Phương án khuyến nghị vẫn hiện trang web (Custom Tab, sheet của Safari) ở bước nhập mật khẩu và chọn tài khoản Google.
  Đó là giới hạn có chủ ý của chuẩn: RFC 8252 §8.12 "native apps MUST NOT use embedded user-agents" **[kiểm]**.

## Hiện trạng (đã kiểm)

| Mục | Giá trị | Nguồn |
|---|---|---|
| Keycloak | 26.2.5 (image `quay.io/keycloak/keycloak:26.2`), không bật feature preview | `docker exec btl-wattprint-keycloak /opt/keycloak/bin/kc.sh --version`; wattprint-fastapi docker-compose.yml |
| Grant Keycloak quảng bá | có `password` và `token-exchange`; **không** có `authorization_challenge_endpoint` | GET `/realms/wattprint/.well-known/openid-configuration` |
| Client `wattprint-mobile` | public, PKCE S256, `directAccessGrantsEnabled=false`, redirect `<scheme>://auth` | keycloak/realm/wattprint-realm.json |
| Realm | đăng ký, xác minh email, quên mật khẩu bật; brute force 10 lần; Google IdP `trustEmail`, liên kết qua `first broker login (re-auth)` | như trên; docs/system/auth/keycloak.md |
| Expo | SDK 58.1.1, `expo-auth-session` 58.0.20, `expo-web-browser` 58.1.0 (dùng `androidx.browser` 1.6.0, chưa có Auth Tab) | `package.json`; `node_modules/expo-web-browser/android/build.gradle` |
| App | Đợt 1 parity (chưa commit): hai nút Google và email, `ui_locales`, `prompt=login`, đổi ngôn ngữ | `src/lib/auth-client.ts`; `src/screens/auth/sign-in.tsx` |
| Theme Keycloak | Keycloakify 11.16.4, luôn tối; khung rail ẩn dưới `lg` nên trên điện thoại đã gọn | wattprint-nextjs apps/keycloak-theme/src/login/components/frame.tsx |
| Theme app | mặc định `system` | `src/stores/preferences-store.ts` |

## So sánh

Điểm: ✅ tốt, ⚠️ được có điều kiện, ❌ không. "Rebuild" = phải build lại dev client (`pnpm android`).

| Phương án | Bảo mật | Native | 2FA / xác minh email / quên MK / đăng ký / brute force | Công sức | Đổi realm, Keycloak | Người dùng tự làm | Rebuild |
|---|---|---|---|---|---|---|---|
| **A. Trình duyệt hệ thống tinh chỉnh + theme giống app (khuyến nghị)** | ✅ chuẩn RFC 8252, PKCE | ⚠️ màn đầu native, bước nhập là trang web trong Custom Tab/sheet | ✅ tất cả chạy, do Keycloak lo | Nhỏ: app vài dòng, theme sáng/tối ở repo web | Không | Không (Google redirect URI của Keycloak đã có) | Không |
| B1. Google native + token exchange V1 (Keycloak 26.2) | ⚠️ feature preview, deprecated "will be removed"; cần FGAP v1; client gọi phải xác thực **[kiểm: token-exchange]** | ✅ Android bottom sheet; ⚠️ iOS vẫn trang web **[đoán]** | ⚠️ user mới được import; user email trùng chưa liên kết thì **bị từ chối** **[kiểm]**; 2FA Keycloak bị bỏ qua **[đoán]** | Lớn: backend mới, thư viện native | Có: bật feature server, quyền exchange trên IdP | Google Console: client Android + SHA-1 mỗi khoá ký, client iOS | Có |
| B2. Google native + JWT Authorization Grant (Keycloak ≥ 26.6) | ✅ chuẩn RFC 7523, supported từ 26.6 **[kiểm]**; có CVE trong 26.5.x | như B1 | ❌ "user should be previously linked"; **không refresh token**, phiên transient **[kiểm]** | Lớn + nâng Keycloak 4 bản minor | Có: nâng Keycloak, client confidential mới, bật grant trên Google IdP | như B1 | Có |
| C. Form email native + ROPC | ❌ RFC 9700 "MUST NOT"; app thấy mật khẩu; OAuth 2.1 bỏ grant này **[đoán: chưa mở lại draft lần này]** | ✅ | ❌ không đăng ký, quên MK, không passkey; required action (xác minh email, đổi MK) làm đăng nhập lỗi **[đoán]**; brute force vẫn đếm **[đoán]** | Vừa + phải tự làm đăng ký/quên MK qua admin API | Có: bật Direct Access Grants cho client public | Không | Không |
| D. SPI tự viết / API first-party (draft) | ⚠️ tự gánh code Java xác thực | ✅ | ⚠️ phải tự dựng lại từng bước | Rất lớn; Keycloak chưa có endpoint của draft **[kiểm: discovery]** | Có: provider jar, flow mới | Không | Có (UI mới) |
| E. Backend làm trung gian (nhận MK hoặc ID token) | ❌ cho MK (như C, thêm một chỗ thấy MK); ⚠️ cho Google (thực chất là B2) | ✅ | như C hoặc B2 | Lớn | Có | như B | Có nếu Google |
| F. Passkey | ✅ chống phishing | ⚠️ trong trình duyệt: sheet passkey của hệ điều hành; native API thì Keycloak không có endpoint, phải SPI **[đoán]** | ✅ trong luồng trình duyệt | Vừa: nâng Keycloak ≥ 26.4 (passkey supported) **[kiểm]** | Có: nâng bản, bật "Enable Passkeys" | Domain thật, HTTPS | Không (nếu qua trình duyệt) |

## Vì sao A

1. Chuẩn: RFC 8252 §5 "native apps MUST use an external user-agent" **[kiểm]**. Google cũng chặn đăng nhập trong WebView. A là
   phương án duy nhất không đổi realm và không nâng Keycloak.
2. Mọi nghiệp vụ Keycloak còn nguyên: brute force, xác minh email, quên mật khẩu, đăng ký, 2FA, liên kết Google có xác thực lại.
   Các phương án native phải dựng lại từng cái, và chỗ nào quên là lỗ hổng.
3. Google trong A đã gần native: một chạm ở app, trình duyệt đi thẳng sang trang chọn tài khoản Google (Chrome đã đăng nhập
   Google thì chỉ cần chọn), rồi quay về app.
4. Các phương án native còn vướng việc ngoài code: SHA-1 của từng khoá ký (debug, EAS, Play App Signing), client iOS, và
   phương án B2 mất refresh token nên phiên 30 ngày của app không còn.

## Rủi ro của A (nói thẳng)

| Rủi ro | Mức | Cách xử lý |
|---|---|---|
| Vẫn thấy trang web ở bước nhập. Người dùng muốn "native hoàn toàn" sẽ không thoả | Trung bình (UX) | Theme giống app, Google đi thẳng; ghi rõ giới hạn trong spec |
| iOS hiện hộp "… muốn dùng … để đăng nhập" của ASWebAuthenticationSession **[kiểm: Expo docs]** | Thấp | `preferEphemeralSession` cho nút email bỏ được hộp này **[đoán: trang Apple không đọc được]**; Google giữ mặc định để dùng cookie Google của Safari |
| Link xác minh email, đặt lại mật khẩu mở ở trình duyệt mặc định, không về app | Trung bình | Chấp nhận; app vẫn bắt `<scheme>://auth` lạc (đã có `+native-intent`); thử trên máy |
| Theme Keycloak sáng/tối theo máy, không theo lựa chọn trong app khi hai cái khác nhau | Thấp | Mặc định app là `system` nên khớp ở đa số trường hợp |
| **App Store 4.8**: có Google thì phải có thêm một cách đăng nhập "giữ email riêng tư"; ngoại lệ chỉ khi app "exclusively uses your company's own account setup" **[kiểm, bản tóm tắt trang Apple]**. Tài khoản email Keycloak có đủ không là **[đoán]** | Cao khi phát hành iOS | Ngoài phạm vi; trước khi lên App Store thêm Sign in with Apple. Keycloak không có sẵn Apple IdP, cần extension **[đoán]** |
| Custom scheme có thể bị app khác đăng ký trùng | Thấp (PKCE chặn đổi code) | App Links / Universal Links để sau (docs/system/auth/keycloak.md đã ghi) |

## Nếu sau này vẫn muốn Google native (B2), điều kiện tối thiểu

Nâng Keycloak ≥ 26.6 (bản mới nhất trên keycloak.org: 26.8.2 **[kiểm]**); client confidential mới; endpoint backend nhận Google
ID token và gọi grant; lần đầu đăng nhập Google vẫn qua trình duyệt để liên kết; tự quản phiên vì không có refresh token
(gọi lại Credential Manager mỗi khi access token hết, 15 phút). Thư viện: `@react-native-google-signin/google-signin`, bản
"Universal" (Credential Manager) **trả phí**, bản miễn phí dựa trên SDK Android đã deprecated **[kiểm]**; hoặc tự viết Expo
module gọi Credential Manager. Cân nhắc lại khi có số liệu tỉ lệ bỏ ngang ở bước đăng nhập.

## Nguồn

- RFC 8252 §5, §8.12: https://www.rfc-editor.org/rfc/rfc8252.html
- RFC 9700 §2.4: https://www.rfc-editor.org/rfc/rfc9700.html
- OAuth 2.1 draft: https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ (chưa mở lại lần này)
- OAuth for First-Party Apps draft-04: https://datatracker.ietf.org/doc/html/draft-ietf-oauth-first-party-apps-04
- Keycloak token exchange (V1 "Preview and Deprecated", user trùng không liên kết bị từ chối, khuyên dùng V2 + JWT grant):
  https://www.keycloak.org/securing-apps/token-exchange ; V2 supported từ 26.2: https://www.keycloak.org/2025/05/standard-token-exchange-kc-26-2
- Keycloak JWT Authorization Grant (Google ID token, `aud` = client ID của Google IdP, chỉ client confidential, không refresh
  token, user phải đã liên kết): https://www.keycloak.org/securing-apps/jwt-authorization-grant ;
  preview 26.5: https://www.keycloak.org/2026/01/jwt-authorization-grant ; supported 26.6: https://www.keycloak.org/docs/26.6.4/release_notes/
- Keycloak bản mới nhất: https://www.keycloak.org/downloads
- Keycloak passkeys supported 26.4: https://www.keycloak.org/2025/09/passkeys-support-26-4
- Apple IdP cho Keycloak (extension cộng đồng): https://github.com/jkasztur/keycloak-apple-social-identity-provider
- Google Credential Manager (bottom sheet native, `setServerClientId` = Web client ID):
  https://developer.android.com/identity/sign-in/credential-manager-siwg ,
  https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation
- Google Sign-In iOS: https://developers.google.com/identity/sign-in/ios/sign-in
- react-native-google-signin (Universal trả phí, Expo plugin, cần dev build, SHA-1): https://react-native-google-signin.github.io/docs/install ,
  https://react-native-google-signin.github.io/docs/setting-up/expo
- Apple App Review 4.8: https://developer.apple.com/app-store/review/guidelines/#login-services
- Expo WebBrowser (`preferEphemeralSession`, tuỳ chọn Custom Tabs): https://docs.expo.dev/versions/latest/sdk/webbrowser/
