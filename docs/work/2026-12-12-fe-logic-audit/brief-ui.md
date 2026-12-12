# Nghiên cứu C: nâng cấp UI app Expo (hiện đại, đẹp, có trang trí) + header

Chỉ nghiên cứu, thiết kế mẫu và làm artifact HTML/SVG minh hoạ trong thư mục `ui-research/` cùng thư mục này. KHÔNG sửa `src`,
không commit, KHÔNG cài skill hay gói nào (`pnpx skills add` bị cấm trong đợt này; chỉ đọc). Báo cáo: `report-ui.md`. Tiếng Việt, ngắn.
Chuẩn dự án: `docs/design-system.md`, `docs/design-system/` (DESIGN.md, tokens.css, gallery.html, research*), `AGENTS.md`,
`docs/components.md`. Quyết định cũ của chủ project: hệ riêng kiểu Sense (v2), ít chữ, mỗi màn một hình chính; không Mobbin.
Ảnh tham chiếu: `wattprint-fastapi/docs/references/sense/frames`. Ảnh màn hiện tại: lấy bằng
`adb -s 3C081JEKB17021 exec-out screencap -p` (Pixel 8a đang chạy app; không đổi dữ liệu).

Việc 1. Skill và tư duy thiết kế: liệt kê skill có thể dùng cho UI dự án và nói thẳng cái nào hợp/không hợp một app React Native
(Android/iOS, không phải web): các skill đã cài (`impeccable`, `hallmark`, `design-taste-frontend`, `frontend-design`, `dataviz`,
`diagram-design`, `hairline-ui`, `design-system`) và các skill trong repo `anthropics/skills` (đọc README/SKILL.md trên GitHub của
repo đó: `algorithmic-art`, `canvas-design`, `theme-factory`, `brand-guidelines`, `web-artifacts-builder`, `frontend-design`...).
Với mỗi skill: làm được gì, có cần web/p5.js/canvas, dùng được cho app RN thế nào (ví dụ sinh nền SVG/PNG tĩnh, hoạ tiết,
minh hoạ), chi phí, rủi ro lệch design system. Kết luận: nên dùng cái nào, ở bước nào, theo thứ tự nào.
Việc 2. Audit UI hiện tại (3-4 màn: Đang dùng, Thống kê, Tiền, Thiết bị; sáng và tối): chỉ ra chỗ nhìn cũ/phẳng/thiếu nhịp, so
với design system và tham chiếu Sense. Đề xuất cải thiện hiện đại cụ thể: nền/gradient nhẹ, hoạ tiết, độ sâu (shadow/elevation),
minh hoạ trạng thái rỗng, số lớn, nhấn màu, bong bóng Sense trang Đang dùng, Wappi như nhân vật, icon. Mỗi đề xuất nêu chi phí
hiệu năng (không phá `docs/performance.md`) và có tương thích dark mode, contrast, reduce motion.
Việc 3. Header: chuông thông báo và avatar (cùng 48 dp tròn, cách nhau chỉ 4 dp, `src/screens/app-header/index.tsx`) nhìn dính,
khó chịu. Đưa 4-5 phương án thiết kế (ví dụ: bỏ nền chuông chỉ còn icon; gộp thành một pill; avatar lớn hơn chuông nhỏ không nền;
tăng khoảng cách và đổi kích thước; chuông chuyển sang chỗ khác; chấm/số thông báo), mỗi phương án có lý do (nhóm Gestalt, hệ
thống thị giác, tham chiếu Material 3/HIG/Sense) và tạo HTML tĩnh dựng đúng token (sáng + tối, khung 412 dp) để so sánh cạnh nhau.
Chọn một phương án khuyến nghị và nói tại sao.
Đầu ra: `report-ui.md` (kết luận về skill, audit, danh sách cải thiện xếp ưu tiên, phương án header khuyến nghị) và các file trong
`ui-research/`. Kết thúc bằng worker_done.
