# Spec: auth mobile ngang web

Bằng chứng chi tiết: `research.md` cùng thư mục. Trạng thái: chờ duyệt.

## Chia 3 đợt, mỗi đợt build, verify và review riêng

| Đợt | Yêu cầu | Nội dung |
|---|---|---|
| 1. Đăng nhập | R1 | Hai nút: Google (`kc_idp_hint=google`) và email (không hint). Đăng ký, quên mật khẩu, xác minh email nằm trên trang Keycloak |
| | R2 | Gửi `ui_locales` theo ngôn ngữ app |
| | R3 | 409 đọc `code`: `account_deleting` có thông báo riêng, không báo "email trùng" |
| | R4 | Nút đổi vi/en ở sign-in và Settings, lưu lựa chọn |
| | R5 | Link điều khoản và quyền riêng tư ở sign-in |
| 2. Account và nhà | R6 | Sửa hồ sơ, đổi mật khẩu, 2FA qua `kc_action` (không `prompt=login`); xử lý success, cancelled, error; so `sub` trước khi nhận token mới; làm mới `/me` |
| | R7 | Mở Account Console cho phiên và thiết bị |
| | R8 | Xoá tài khoản: xác nhận, `DELETE /users/me`, xử lý 202/204 và `home_has_members`, `account_deleting`, `account_delete_unavailable`, xong thì đăng xuất |
| | R9 | Chưa có nhà: nhập mã mời hoặc xem nhà demo |
| | R10 | Đọc home role; `viewer` ẩn mọi thao tác ghi |
| 3. Demo khách và Privacy | R11 | Sign-in hiện danh sách nhà demo, vào dùng thử không cần tài khoản; guest ẩn sửa hồ sơ, bảo mật, mã mời |
| | R12 | Privacy: consent, log gửi ra ngoài, mức dữ liệu AI, bảng lưu trữ, xoá lịch sử (có xác nhận), thành viên, theo home role |
| | R13 | Export JSON gom ở app, báo lỗi nếu thiếu nguồn, chia sẻ rồi xoá tệp tạm |

## Thiết kế demo khách (ngang web)

Người dùng bấm "Xem nhà demo" ở sign-in, chọn nhà, vào ngay dashboard ở chế độ chỉ đọc; đổi nhà demo được; đăng xuất đóng phiên.
Token khách do client `wattprint-web` cấp, nên làm mới và đăng xuất cần secret. App không giữ secret: account service làm thay.
**Không đổi realm.**

| Endpoint mới (public, qua Envoy) | Làm gì |
|---|---|
| `POST /demo/homes/{key}/guest/mobile` | Cùng `create_guest`, không cần `X-Demo-Secret` |
| `POST /demo/guest/refresh` | Làm mới token khách; lỗi trả `400 invalid_grant` giống Keycloak để app dùng lại logic cũ |
| `POST /demo/guest/logout` | Đóng phiên khách ở Keycloak |

- Refresh và logout đọc `sub` trong refresh token và **kiểm bảng guest (còn ACTIVE) trước khi gọi Keycloak**.
  Gọi trước rồi mới kiểm sẽ xoay mất token của tài khoản thật. `sub` đọc chưa xác minh chỉ để lọc; Keycloak vẫn kiểm chữ ký.
- App lưu cờ "phiên khách" cạnh refresh token, chỉ đổi URL refresh và logout. Đăng nhập thật thì thay cả hai.
- Guest nhận biết bằng đuôi email như web: ẩn sửa hồ sơ, bảo mật, mã mời.

| Yêu cầu thêm | Nội dung |
|---|---|
| R14 | Phiên chỉ đọc hiện đang xem nhà demo nào và đổi nhà demo được, như web |

Phương án đã loại: nhúng secret vào app (lộ ngay); client mới có password grant (phải re-import realm);
đi vòng qua server Next (mobile phụ thuộc web, thêm một tầng giữ secret).

## Areas of concern

| Điểm | Rủi ro | Cách xử lý |
|---|---|---|
| Tạo guest không cần secret | Script chiếm hết 500 suất, web cũng mất demo | Cột `channel` trong `tb_guest_provision` (migration), trần 100 guest mobile đang sống; giữ 5/phút mỗi IP, 20/phút chung |
| IP người gọi | Sau nginx, Envoy có thể chỉ thấy IP của proxy, mọi người dùng chung một hạn mức | Cấu hình số hop tin cậy theo môi trường, có test; không đọc `X-Demo-Visitor` ở đường mobile |
| Refresh hộ | Thành đường refresh cho tài khoản web thật | Kiểm guest trước, test từ chối tài khoản thật |
| `kc_action` | Trình duyệt đang giữ phiên người khác | So `sub`, khác thì bỏ token |
| Link trong email Keycloak | Mở trình duyệt, không quay về app | Chấp nhận, thử trên máy |

Play Integrity (chứng thực thiết bị) để sau; thêm khi thấy lạm dụng thật.

## Ngoài phạm vi

Form mật khẩu native, đổi realm, theme Keycloak theo app, xoá 2 nút thử.

## Docs cần cập nhật

`wattprint-expo`: `docs/client-state.md`, `docs/data-fetching.md`, `README.md`. `wattprint-fastapi`: docs/system/auth/keycloak.md, rule `auth.md`.
