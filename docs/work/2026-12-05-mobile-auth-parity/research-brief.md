Bạn là worker F (chỉ nghiên cứu, KHÔNG sửa code). Mục tiêu của người dùng: mobile (D:\Dev_Projects\project-wattprint\wattprint-expo) có phần auth y hệt web WattPrint (wattprint-nextjs/apps/dashboard) trên cùng backend (wattprint-fastapi: account service, Envoy, Keycloak + theme).
Điểm xuất phát: D:\Dev_Projects\project-wattprint\docs\business\01-tai-khoan-xac-thuc\README.md (do agent khác viết, chưa audit: kiểm lại bằng code, ghi chỗ sai).
Ghi một file duy nhất D:\Dev_Projects\project-wattprint\wattprint-expo\docs\work\2026-12-05-mobile-auth-parity\research.md, tiếng Việt, ngắn, bảng, mỗi khẳng định có file:dòng:
1. Nghiệp vụ auth phía web/backend: đăng nhập, đăng ký, quên mật khẩu, xác minh email, Google, 2FA, đăng nhập demo, callback/state/PKCE, lưu và refresh token, hết phiên, đăng xuất (cả phiên Keycloak), gọi /me và đồng bộ tên, onboarding/lời mời hộ nếu gắn với đăng nhập, màn Account/Privacy (đổi tên, mật khẩu, export, xoá tài khoản), phân quyền/demo chỉ đọc, locale và theme truyền sang Keycloak.
2. Mobile hiện có gì (src/lib/auth-*, session, storage, http, stores, features/auth, features/profile, routes (auth)), test nào đang bao.
3. Bảng đối chiếu từng nghiệp vụ: có đủ / thiếu / khác web, việc cần làm, cần đổi backend hoặc realm Keycloak không (client mobile, redirect URI), rủi ro bảo mật.
4. Câu hỏi chỉ người dùng quyết được.
Ràng buộc: đọc AGENTS.md và docs của repo; không in giá trị secret; không đổi realm, không commit. Có thể gọi GET công khai vào stack đang chạy (API 21093, Keycloak 21095) để xác nhận. Không đụng emulator.
worker_done: đường dẫn file, 5 khoảng thiếu lớn nhất, câu hỏi mở.
Placement: this machine (local), the user named it.
