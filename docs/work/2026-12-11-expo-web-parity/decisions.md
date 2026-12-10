# Quyết định trong lúc chạy

## D1. Thông báo điện thoại (2026-12-11)

| Lựa chọn | Đánh giá |
| --- | --- |
| FCM HTTP v1 gọi thẳng từ service `notification` | Chọn. Đẩy ngay, không thêm bên thứ ba |
| Expo Push Service | Loại: cần `eas credentials` (repo cấm) và thêm một bên nhận dữ liệu |
| Chỉ thông báo cục bộ do app tự đồng bộ nền | Dùng làm dự phòng khi chưa có cấu hình FCM |

FCM cần `google-services.json` (app) và service account (backend), chỉ chủ tài khoản Firebase tạo được. Vì vậy: làm đủ
đường FCM, tắt khi chưa cấu hình; khi đăng ký FCM không được thì app đồng bộ nền (`expo-background-task`) và tự bật
thông báo cục bộ cho tin mới (chậm, tối thiểu khoảng 15 phút).

## D2. Hợp đồng API thông báo (backend và app cùng theo)

| Method, path (sau `/api/v1`) | Body, trả về |
| --- | --- |
| `PUT /notifications/devices` | `{token, platform: "android"}` trả 204; token đã thuộc người khác thì chuyển chủ |
| `DELETE /notifications/devices` | `{token}` trả 204 |
| `GET /notifications` | tối đa 50, mới nhất trước: `{id, kind, title, body, target, created_at, read_at}` cùng các field đang có |
| `POST /notifications/{id}/read` | 204; của người khác trả 404 |
| `POST /notifications/read-all` | 204 |

`target`: `alerts`, `bill`, `plan`, `stats` hoặc `null`. Một sự việc gửi cả email lẫn điện thoại chỉ hiện một dòng.
`title`, `body` theo ngôn ngữ của người dùng như email hiện tại. Dữ liệu FCM mang `{notification_id, target}`.
Công tắc `notify_anomaly`, `notify_tier`, `weekly_summary` áp cho cả hai kênh; đồng ý email chỉ áp cho email.

## D3. Worker không commit

Coordinator kiểm, review rồi commit theo giai đoạn, để các worker chung một repo không tranh index.

## D4. Firebase đã cấu hình (2026-12-11)

Dùng project có sẵn `wattprint`: đã bật Firebase, thêm 3 app Android, bật FCM, tạo service account `wattprint-fcm` chỉ có
quyền gửi. Thay phần "chỉ chủ tài khoản tạo được" ở D1.

Chính sách tổ chức `iam.disableServiceAccountKeyCreation` cấm tạo file khoá. Không gỡ chính sách (chốt bảo mật). Sender
dùng Application Default Credentials (`google.auth.default()`), nhận mọi loại thông tin xác thực.

| Thứ | Chỗ | Ghi chú |
| --- | --- | --- |
| `google-services.json` | gốc repo Expo | gitignore; EAS và CI cần file này khi build |
| Xác thực gửi | ADC | Máy dev cần người dùng chạy một lệnh (mở trình duyệt), xem dưới |
| Kiểm API | `validate_only` với token của chủ project trả 200 (2026-12-11) | |

Việc người dùng cần làm một lần để backend local gửi được thông báo thật:

```
gcloud auth application-default login --impersonate-service-account=wattprint-fcm@wattprint.iam.gserviceaccount.com
```
