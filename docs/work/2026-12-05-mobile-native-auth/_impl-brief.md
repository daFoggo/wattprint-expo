Bạn là implementer. Làm plan.md (T1-T5) trong D:\Dev_Projects\project-wattprint\wattprint-expo\docs\work\2026-12-05-mobile-native-auth theo spec.md đã duyệt. Test trước cho T1, T2. Không commit, không đổi realm, không bật feature Keycloak.
Đổi so với plan: dùng emulator-5554 (Metro 11094 đang chạy) thay Pixel; coordinator cho phép restart riêng container keycloak local sau khi chép jar theme (không xoá volume). Chỉ dùng tài khoản seed hoặc tài khoản test local, không in mật khẩu. Trong wattprint-expo có việc auth chưa commit và worker khác sẽ dựng màn: chỉ đụng file của bạn.
Viết report.md cùng thư mục (kết quả lệnh, đã/chưa kiểm), rồi worker_done. Không tự review.

## Chạy lại (2026-12-05)
Một worker trước đã làm dở rồi bị dừng. Trước hết xem git status/diff phần file thuộc việc này, giữ phần đúng, làm nốt; không revert thay đổi của người khác. Gọi skill sdlc:sdlc và làm theo (lane L đã chốt, spec/plan đã duyệt), đọc skill mà hook gợi ý trước khi sửa.
Trong wattprint-nextjs chỉ được đụng apps/keycloak-theme; thay đổi ở apps/dashboard là của người khác.
