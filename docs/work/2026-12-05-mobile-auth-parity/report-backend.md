# Report backend: kiểm live demo khách mobile (2026-12-05)

Stack `btl-wattprint`, `docker compose up -d --build` (không xoá volume, Keycloak không bị tạo lại, realm không import lại). Account DB ở `a1d4f7c92e50 (head)`. Envoy chạy với `xff_num_trusted_hops: 0`. Gọi qua `http://127.0.0.1:21093`.

| # | Kiểm | Kết quả |
|---|---|---|
| 1 | `GET /demo/homes` | 200, key `2`, `5`, `101` |
| 2 | `POST /demo/homes/2/guest/mobile` | 200, đủ 5 trường `DemoTokens`; refresh token có `sub`, `typ=Refresh`, `azp=wattprint-web` |
| 3 | Token khách: `GET /users/me`, `GET /homes/current` | 200, 200 (`role=viewer`) |
| | `POST /homes/current/invites` | 403 `home_owner_required` |
| 4 | Refresh (form như app gửi) | 200, refresh token đổi, access token mới dùng được |
| 5 | Logout | 204 |
| 6 | Refresh sau logout | 400 `invalid_grant` |
| | Logout lần hai | 204 (Keycloak nhận; app không cần xử lý gì thêm) |
| 7 | Refresh token tài khoản thật (user tạm, đã xoá) vào refresh và logout | 400 `invalid_grant` cả hai; token đó vẫn refresh được ở Keycloak sau đó |
| 8 | Route web: không secret, sai secret | 403 `demo_forbidden` |
| 9 | Nhà không tồn tại; token rác | 404 `demo_home_not_found`; 400 `invalid_grant` |
| 10 | 5 lần tạo tiếp trong cùng phút, mỗi lần giả `X-Client-IP`, `X-Forwarded-For`, `X-Demo-Visitor` khác | 200 x4 rồi 429 `demo_rate_limited`, `Retry-After: 60`: header giả không né được hạn mức |

Không có lỗi nào phải sửa; không đổi code.

## Ghi nhận

- Logout không giải phóng suất: hàng khách giữ `ACTIVE` đủ 24 giờ, nên trần 100 mobile là "tạo trong 24 giờ", không phải "đang dùng". Đúng spec; đổi nếu demo hay hết suất.
- Lần kiểm để lại 5 khách `mobile` trong dev DB; sweep tự xoá sau 24 giờ.

## Chưa kiểm

- Sau nginx (`XFF_TRUSTED_HOPS=1`): chỉ kiểm bằng container Envoy tạm, chưa trên production.
- Trần 100 trên stack thật (chỉ test tự động), token hết hạn sau 24 giờ, full test suite, app trên điện thoại.
