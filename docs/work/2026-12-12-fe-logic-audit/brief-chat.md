# Nghiên cứu D: UI chat Wappi trên app (giao diện, streaming, animation, hiệu năng)

Chủ project (2026-12-12): UI chat hiện "rất kém, không tối ưu, không có animation, thông tin, streaming như web"; muốn
tìm thư viện/chuẩn tốt nhất để xử lý. Chỉ nghiên cứu, khảo sát, làm mẫu trong `chat-research/` cùng thư mục; KHÔNG sửa `src`,
không commit, không cài gói. Báo cáo: `report-chat.md`. Tiếng Việt, ngắn. Nguồn: tài liệu chính thức / repo GitHub thật, chỉ dẫn
URL bạn đã mở được.

Đọc trước: `AGENTS.md`, `docs/performance.md`, `docs/design-system.md`, `docs/components.md`, `report-copilot.md` (lệch logic
đã thấy). Web chuẩn: `wattprint-nextjs/apps/dashboard/features/copilot` (components, stream.ts, store.ts, text.ts, chart.ts) và
`wattprint-nextjs/packages/ui-patterns/src/wappi.tsx`. App: `src/features/copilot`, `src/screens/wappi`, `src/lib/sse.ts`.
Emulator `emulator-5554` đang chạy app dev (khách nhà mẫu); mở tab Wappi, gửi vài câu, chụp màn, đo
(`adb -s emulator-5554 shell dumpsys gfxinfo com.dafoggo.wattprint.dev` khi stream và khi cuộn). Không đổi dữ liệu khác.

Việc 1. So web và app từng phần: danh sách tin, bong bóng, markdown, streaming từng token (con trỏ, chữ hiện dần), trạng thái
"đang nghĩ"/công cụ đang chạy/nguồn, widget/biểu đồ trong câu trả lời, lịch sử hội thoại, cuộn tự động khi stream, nút dừng/
gửi lại/chép, bàn phím, Wappi avatar động theo mood, rỗng/lỗi/offline. Ghi chỗ app kém kèm `file:dòng` và nguyên nhân gốc
(re-render mỗi chunk, setState theo từng token, ScrollView thay list ảo, markdown parse lại toàn bộ, thiếu keyboard handling).
Việc 2. Thư viện và mẫu tốt nhất cho chat AI trên React Native/Expo SDK 58 (RN 0.88, Reanimated 4, FlashList 2 đã có):
list (FlashList v2 `maintainVisibleContentPosition`/`startRenderingFromBottom`, LegendList, inverted list), bàn phím
(`react-native-keyboard-controller` KeyboardChatScrollView/KeyboardStickyView), markdown streaming (vd `react-native-enriched-markdown`,
`react-native-marked`, `streamdown`-like cho RN, hoặc tự parse tăng dần), hiệu ứng chữ stream (fade-in theo từ bằng Reanimated),
bộ chat sẵn (gifted-chat, Vercel AI SDK `useChat` + `expo/fetch` streaming, assistant-ui RN nếu có). Với mỗi lựa chọn: tương thích
SDK 58/New Arch, bảo trì, kích thước, hiệu năng, công sức tích hợp, rủi ro. Kết luận chọn bộ nào và vì sao.
Việc 3. Thiết kế chat mục tiêu cho app (mobile, kiểu Sense, ít chữ): cấu trúc component, luồng dữ liệu stream (gom chunk theo
khung hình, store), animation (tin mới vào, chữ stream, trạng thái nghĩ, nút gửi/dừng, nhảy tới cuối), haptics, a11y, reduce motion.
Làm mock HTML tĩnh sáng/tối khung 412 dp trong `chat-research/`. Kèm kế hoạch triển khai theo thứ tự (task, file, test, rủi ro).
Kết thúc bằng worker_done.
