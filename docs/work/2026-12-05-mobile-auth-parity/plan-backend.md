# Plan backend: demo khách cho mobile (R11)

Lane L (account service, migration, Envoy). Spec: `spec.md`, mục "Thiết kế demo khách" và "Areas of concern".
Repo: `wattprint-fastapi`, base `356689630db132eda5383c84e67c82e2f886bd13` (cây sạch). Build inline, test đỏ trước.

## Quyết định

- Refresh/logout nhận `application/x-www-form-urlencoded` (app đang gửi form cho Keycloak); parse bằng stdlib, không thêm `python-multipart`.
- Lỗi token: `400` body `{"detail", "code": "invalid_grant", "error": "invalid_grant"}` (app đọc `error`).
- IP người gọi: Envoy ghi đè `x-client-ip` bằng địa chỉ downstream đã tin cậy; số hop là `XFF_TRUSTED_HOPS` (mặc định 0, sau nginx đặt 1). Account chỉ tin header khi request có `x-gateway-key`. Không đọc `X-Demo-Visitor` ở đường mobile.
- Trần mobile: 100 hàng `channel='mobile'` ở `PROVISIONING`/`ACTIVE`; trần chung 500 giữ nguyên; hạn mức phút dùng chung `_quota`.

## Task

| # | File | Test chứng minh | Standards |
|---|---|---|---|
| 1 | `services/account/alembic/versions/<mới>.py`, `models/model_guest_provision.py`: cột `channel` | `test_schema_parity.py` (upgrade, downgrade, upgrade) | migrations.md |
| 2 | `services/demo.py`, `routes/demo.py`, `utils/exceptions.py`, `libs/.../identity.py` (`from_gateway`): 3 endpoint | `tests/test_demo_mobile.py`, `test_api.py` PUBLIC | `auth.md` |
| 3 | envoy/envoy.yaml, docker-compose.yml, `.env.example` | `tests/contract/test_envoy_config.py`; `envoy --mode validate` container tạm | `auth.md` |
| 4 | docs/system/auth/keycloak.md, `.claude/rules/auth.md`, `REVIEW.md`, docs/system/deploy.md | đọc lại | |

## Review Focus

- Refresh token của tài khoản thật: từ chối trước khi gọi Keycloak (test: `keycloak.calls == []`).
- Body rác, thiếu token, JWT hỏng: `400 invalid_grant`, không 500.
- Keycloak chết khi refresh: `503`, app giữ phiên.
- Client tự gửi `x-client-ip` thẳng vào service (không có gateway key): bị bỏ qua.
- Web guest không chiếm suất mobile và ngược lại.

## Hợp đồng 3 endpoint (đã build)

Base `{API_URL}` = `.../api/v1`. Không endpoint nào cần `Authorization`, secret hay header riêng. Lỗi có dạng `{"detail": string, "code": string}`.

`DemoTokens` = `{"access_token", "refresh_token", "id_token": string, "expires_in", "refresh_expires_in": int}`. Token do client `wattprint-web` cấp.

| Endpoint | Request | Thành công | Lỗi |
|---|---|---|---|
| `POST /demo/homes/{key}/guest/mobile` | không body; `key` lấy từ `GET /demo/homes` | `200 DemoTokens` | `404 demo_home_not_found`; `429 demo_rate_limited` (`Retry-After: 60`); `503 demo_full`; `503 demo_unavailable` |
| `POST /demo/guest/refresh` | `application/x-www-form-urlencoded`: `refresh_token` (field khác như `grant_type`, `client_id` bị bỏ qua) | `200 DemoTokens`; refresh token xoay, phải lưu cái mới | `400 invalid_grant`; `503 demo_unavailable` |
| `POST /demo/guest/logout` | như refresh | `204`, body rỗng | `400 invalid_grant`; `503 demo_unavailable` |

- Body của `400`: `{"detail": "This demo session has ended", "code": "invalid_grant", "error": "invalid_grant"}`. App coi là hết phiên.
- `503` và lỗi của gateway (`429 gateway_busy`, `503 gateway_unavailable`) không phải hết phiên: giữ token.
- Phiên khách còn dùng được khi hàng guest còn `ACTIVE` (24 giờ, rồi sweep).

## Triển khai

- `docker compose up -d --build` (account tự chạy migration `a1d4f7c92e50`; envoy phải được **tạo lại**). Chỉ `restart` envoy cũ với envoy.yaml mới sẽ không khởi động được, vì lệnh `sed` cũ không điền `__XFF_TRUSTED_HOPS__`.
- Production (sau nginx): đặt `XFF_TRUSTED_HOPS=1` trong `.env`.

## Giới hạn đã biết

- Trần 100/500 là đếm rồi ghi, không khoá: request đồng thời có thể vượt vài suất (hạn mức 20/phút chặn trên).
- Hạn mức phút tính theo process (shortcut có sẵn).
