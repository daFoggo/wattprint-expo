# Intent: auth mobile ngang web

Source: yêu cầu người dùng 2026-12-05. Record: không có ticket.

- **Vấn đề (lời người dùng):** "implement lại y hệt phần auth cho app của wattprint vào mobile".
- **Kết quả:** mọi nghiệp vụ auth của web làm được trên mobile, cùng backend và realm.
- **Chạm tới:** `wattprint-expo` (auth, session, storage, màn); `wattprint-fastapi` (account, Envoy) cho demo khách.
- **Đã chốt:** phạm vi toàn bộ (đăng nhập, Account, mã mời, demo, chỉ đọc, Privacy); demo khách chưa đăng nhập phải có, chấp nhận đổi backend;
  đăng nhập 2 nút, form mật khẩu ở Keycloak; thêm nút đổi ngôn ngữ; giữ 2 nút thử trong Settings.
- **Ràng buộc:** không nhúng secret vào app; không form mật khẩu native; riskyPaths.
- **Mở:** URL public đang trả 502, kiểm chứng trên stack local.
