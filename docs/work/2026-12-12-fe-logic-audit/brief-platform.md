# Vùng: Đăng nhập, Quyền riêng tư, Hồ sơ/Cài đặt, Thông báo, lớp nền chung

Đọc trước: brief-common.md cùng thư mục.

Báo cáo ghi vào: report-platform.md

Phạm vi:
- Web: features/auth, features/privacy, app/[locale]/(dashboard)/(pages)/dashboard/settings/* (account, notifications, privacy), lib/http.ts, lib/errors.ts, lib/action-result.ts, lib/auth.ts, lib/dal.ts, lib/time.ts, i18n/, messages/ (vi, en).
- App: src/features/auth, privacy, profile, notifications; src/lib (http, errors, session, auth-*, query-client, format, storage, push-device, online-manager); i18n của app.
- Chú ý: xử lý lỗi API và mã lỗi, refresh token/đăng xuất, validate form (mật khẩu, email, tên) so với schemas web, xuất/xoá dữ liệu, đồng ý, công tắc thông báo, khoá chuỗi i18n còn thiếu hoặc lệch nghĩa giữa web và app, định dạng số/ngày/tiền (vi/en), query-client default (staleTime, retry).
