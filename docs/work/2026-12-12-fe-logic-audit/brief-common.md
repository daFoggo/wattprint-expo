# Audit logic FE: app Expo so với web (brief chung)

Bối cảnh: app Expo (`D:\Dev_Projects\project-wattprint\wattprint-expo`) phải dùng CÙNG logic phía FE như web
(`D:\Dev_Projects\project-wattprint\wattprint-nextjs\apps\dashboard`: `features/*`, `lib/*`, `i18n`, `messages`, và
`packages/ui-patterns`). Backend (`wattprint-fastapi`) đã chung. Giai đoạn đầu app được viết mà chưa đối chiếu logic web,
nên cần audit từng chức năng. KHÔNG sửa code, chỉ đọc và báo cáo. Chủ project muốn biết sự thật, không cần tô hồng.

Với MỖI chức năng trong vùng của bạn, đọc code web trước, rồi code app, và so:
1. Nguồn dữ liệu: endpoint, tham số, cách chọn khoảng ngày/múi giờ, phân trang.
2. Logic biến đổi: công thức, làm tròn, đơn vị, ngưỡng, bậc giá, mặc định, fallback, thứ tự sắp xếp, gộp nhóm.
3. Trạng thái: loading, rỗng, lỗi, offline, chưa đủ dữ liệu, quyền (role owner/member/viewer), điều kiện hiển thị.
4. Hành động ghi: payload, validate (schema zod ở web so với app), tác dụng phụ (invalidate cache, redirect, toast).
5. Cache/refetch: staleTime, key, polling/SSE, invalidation sau mutation.
6. Bản địa hoá: chuỗi vi/en, định dạng số, tiền, ngày.
Bỏ qua khác biệt thuần UI/layout hợp lý cho mobile. Chỉ ghi khi hành vi hoặc kết quả hiển thị khác.

Mỗi phát hiện ghi: mã (ví dụ ENR-01), mức (MUST = sai kết quả/mất dữ liệu/lệch tiền; SHOULD = lệch hành vi người dùng thấy;
MINOR = lệch nhỏ), chức năng, bằng chứng `file:dòng` ở CẢ web và app, web làm gì, app làm gì, cách sửa đề xuất (ngắn).
Có thể đưa dùng chung bằng cách trích hàm thuần (`src/lib` hoặc `features/<x>/…`) và test; nêu rõ nếu nên dùng lại logic.
Cũng liệt kê rõ các chức năng đã khớp (một dòng mỗi cái, kèm file đã so) để biết phạm vi đã soát. Không bịa: không chắc thì ghi "chưa chắc".

Giao nộp: ghi báo cáo vào file được giao trong `D:\Dev_Projects\project-wattprint\wattprint-expo\docs\work\2026-12-12-fe-logic-audit\`
(chỉ file đó, không đụng file khác, không commit, không chạy build/test nặng). Kết thúc bằng worker_done kèm số MUST/SHOULD/MINOR.
Không đọc `.env`, token. Tiếng Việt, ngắn gọn.
