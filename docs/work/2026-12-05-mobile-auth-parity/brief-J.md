Bạn là worker J (implementer mobile). Làm đợt 1 (R1-R5) trong D:\Dev_Projects\project-wattprint\wattprint-expo\docs\work\2026-12-05-mobile-auth-parity\spec.md (xem research.md cùng thư mục), repo D:\Dev_Projects\project-wattprint\wattprint-expo.
Quy trình: invoke skill sdlc:sdlc (lane L, spec đã duyệt, không brainstorming lại), ponytail, superpowers writing-plans ngắn lưu plan-stage1.md cạnh spec rồi build inline, TDD cho logic mới, verification-before-completion. Đọc AGENTS.md, docs liên quan, wattprint-base. UI bám web (apps/dashboard sign-in) và docs/design-system.md; chuỗi en+vi.
Repo có thay đổi cũ chưa commit: giữ nguyên. Không commit, không đổi realm/backend (worker khác đang làm backend).
Kiểm trên emulator-5554 (cửa sổ người dùng đang xem, đừng tắt/khởi động lại, đừng xoá dữ liệu app tuỳ tiện). Metro đã chạy ở cổng 11094 do coordinator: dùng lại. Đăng nhập thật cần tài khoản thì `ask`; không tự tạo mật khẩu thay người dùng.
Cuối: pnpm format:check && pnpm check. Không tự gọi reviewer.
worker_done: file đã đổi, từng R đã kiểm bằng gì, kết quả lệnh nguyên văn, phần chưa kiểm.
Placement: this machine (local), the user named it.
