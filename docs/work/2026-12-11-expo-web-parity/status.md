# Trạng thái chạy (đọc file này đầu tiên sau compact)

Cách làm: `D:\Dev_Projects\project-wattprint\CLAUDE.md`. Người dùng ngủ từ đêm 2026-12-11: chạy đến hết, không hỏi,
commit local theo giai đoạn, không push. Plan: `plan.md`. Spec: `spec.md`. Quyết định: `decisions.md`.

| GĐ | Trạng thái |
| --- | --- |
| Plan và spec | xong (`7dba7d1`), đã thêm thông báo điện thoại |
| 0 Nền | đang làm |
| 1 Tiền, 2 Thiết bị, 3 Cảnh báo, 3b Thông báo, 4 Thống kê, 5 Kế hoạch và Tổng quan, 6 Wappi, 7 Giọng, 8 Hoàn thiện | chưa |

Base review của code: `7dba7d1` (expo), `a96b1c8` (fastapi).

FCM: project `wattprint`, xác thực ADC, không có file khoá (decisions.md D4). Người dùng còn một lệnh `gcloud auth
application-default login` (ghi trong D4).

## FCM đổi tài khoản (2026-12-11, đêm)

- Dự án Firebase mới: `wattprint-8de4f` (tài khoản accpgrnay2). Thay `wattprint` ở D4 và FCM_PROJECT_ID. Đã tạo 3 app Android, tải `google-services.json`.
- ADC đã đăng nhập, quota project `wattprint-8de4f`; dry run `validate_only` trả 200. Không cần service account hay khoá.
- Hai worker bị đóng nhầm, đã chạy lại: backend ctx_372fae3f094f, GĐ 0 ctx_30d643cb3265.
- Người dùng cấp toàn quyền (2026-12-11, đêm): migration và lệnh docker local không cần hỏi duyệt. Push/deploy chưa làm vì mục tiêu không cần.
- Xong: GĐ 0 (expo c695dd4, R1 + R2 ship), backend thông báo đẩy (fastapi c86cb0c, R1 + R2 ship). Đang chạy: worker component dùng chung (ctx_34f050fea9c5, brief-shared.md); đã đăng ký sẵn area i18n money, devices, stats (chưa commit). Tiếp: GĐ 1, 2, 4 song song, rồi 3, 5, 6, 7, 3b (app), 8. Nghiệm thu emulator của GĐ 0 (SSE thật, voice quá 30 s) làm cùng GĐ 1.
