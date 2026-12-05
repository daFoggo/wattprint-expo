# Spec: đăng nhập trình duyệt hệ thống, tinh chỉnh cho gần native

Bằng chứng và so sánh: `research.md` cùng thư mục. Trạng thái: chờ duyệt. Lane L (auth).
Nền: đợt 1 của `../2026-12-05-mobile-auth-parity/spec.md` (hai nút, `ui_locales`, đổi ngôn ngữ) đã làm, chưa commit.

## Quyết định

Giữ OIDC authorization code + PKCE qua trình duyệt hệ thống. Không form mật khẩu native, không password grant, không Google
SDK native. Lý do: RFC 8252 §5 và §8.12, RFC 9700 §2.4; Keycloak 26.2.5 không có đường chuẩn đổi Google ID token cho client
public (`research.md`, mục "So sánh").

## Yêu cầu

| # | Yêu cầu | Kiểm bằng |
|---|---|---|
| N1 | Nút Google gửi `kc_idp_hint=google`: một chạm, trình duyệt mở thẳng trang chọn tài khoản Google (đã có, giữ) | test `auth-client`; máy thật, stack public |
| N2 | Nút email mở trang Keycloak có đăng nhập, đăng ký, quên mật khẩu (đã có, giữ) | máy thật |
| N3 | iOS: nút email mở phiên riêng tư (`preferEphemeralSession: true`) để không hiện hộp hỏi của hệ thống và không dùng chung cookie. Nút Google giữ mặc định (cần cookie Google của Safari). Android không đổi | test `auth-client` kiểm tuỳ chọn truyền vào `promptAsync`; iOS: chưa có máy, ghi là chưa kiểm |
| N4 | Keycloak trả `error=access_denied` (người dùng huỷ ở Google hoặc Keycloak) thì coi như đóng trình duyệt: trả `null`, không hiện lỗi | test `auth-client` |
| N5 | Theme Keycloak: với client `wattprint-mobile`, sáng hoặc tối theo `prefers-color-scheme` của máy; client `wattprint-web` giữ tối như cũ | build theme, chạy Keycloak local, mở trên máy ở cả hai chế độ |
| N6 | Docs ghi quyết định "không form mật khẩu native" kèm lý do và đường nâng cấp (Google native cần Keycloak ≥ 26.6) | `scripts/docs-links.test.ts` |

## Không đổi

Realm `wattprint` (không re-import, không bật Direct Access Grants, không bật feature preview), bản Keycloak, backend,
`auth-service.ts` (lưu token, refresh, đăng xuất), route.

## Areas of concern

| Điểm | Rủi ro | Cách xử lý |
|---|---|---|
| N3 ephemeral | Autofill mật khẩu iCloud trong phiên riêng tư chưa kiểm **[đoán: vẫn chạy]** | Ghi chưa kiểm; bỏ N3 nếu thử trên iPhone thấy mất autofill |
| N4 `access_denied` | Che mất lỗi thật mang cùng mã | Chỉ map đúng mã `access_denied`; mã khác vẫn ném lỗi |
| N5 | Thẻ `html` đang cứng `class="dark"` và nền tối viết sẵn (apps/keycloak-theme/index.html): chế độ sáng có thể chớp tối khi chuyển trang | Chấp nhận chớp ngắn, hoặc đặt nền theo `prefers-color-scheme` bằng CSS; kiểm trên máy |
| N5 | Jar theme nằm ở wattprint-fastapi keycloak/providers/; đổi jar cần khởi động lại Keycloak | Làm trên stack local; stack public do người dùng triển khai |
| Google trên stack local | Redirect URI local chưa đăng ký ở Google (`report-stage1.md`) | Kiểm Google trên stack public; ghi rõ nếu public đang 502 |
| App Store 4.8 | Có Google thì cần thêm cách đăng nhập giữ email riêng tư | Ngoài phạm vi; ghi vào backlog trước khi phát hành iOS |

## Ngoài phạm vi

Google native (Credential Manager), Sign in with Apple, passkey, nâng Keycloak, App Links/Universal Links, tô màu thanh
Custom Tab.

## Docs cần cập nhật

`wattprint-expo`: `docs/client-state.md` (mục đăng nhập), `README.md` (quyết định). Theme: README của
`wattprint-nextjs/apps/keycloak-theme` nếu có mục theme. `wattprint-fastapi`: docs/system/auth/keycloak.md (dòng Login theme).

Coordinator duyệt 2026-12-05 (người dùng uỷ quyền), phương án A.
