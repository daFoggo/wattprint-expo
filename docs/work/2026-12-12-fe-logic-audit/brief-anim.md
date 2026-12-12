# Nghiên cứu B: animation và chuyển cảnh cho app Expo (mượt, tự nhiên, native)

Chỉ nghiên cứu và khảo sát, KHÔNG sửa code trong `src`, không commit. Báo cáo: `report-anim.md` (cùng thư mục). Tiếng Việt, ngắn.
Repo: `D:\Dev_Projects\project-wattprint\wattprint-expo`. Đọc trước: `docs/design-system.md`, `docs/design-system/` (phần motion),
`docs/components.md`, `AGENTS.md`, `docs/performance.md`. Chủ project KHÔNG muốn animation phức tạp: muốn cảm giác mượt, tự nhiên,
giống native, chuyển màn và luồng liền mạch. Không dùng Mobbin (quyết định cũ của chủ project); dùng tài liệu chính thức và
nguồn đáng tin, chỉ dẫn URL thật bạn đã mở được.

Việc 1. Khảo sát hiện trạng: stack (expo-router ~58, react-native-reanimated 4.7, worklets, gesture-handler 3, screens),
chỗ đang có animation (`src/components/snackbar.tsx`, actionsheet, modal, `src/screens/now/device-mix.tsx`, FloatingTabBar), chuyển
màn hiện dùng gì (Stack `animation`, `presentation`, tab bar), có tôn trọng reduce motion không, đọc app thật trên Pixel 8a nếu cần
(adb serial `3C081JEKB17021`, bản dev đã chạy; không đổi dữ liệu). Liệt kê chỗ "cứng" (xuất hiện/đóng đột ngột, danh sách, chuyển
tab, skeleton sang nội dung, đổi số, mở chi tiết thiết bị, bottom sheet, tiến trình).
Việc 2. Nghiên cứu best practice mobile: Material 3 motion (duration/easing token), Apple HIG motion, Android predictive back,
Expo Router/React Navigation native stack transitions (`animation`, `gestureEnabled`, `fullScreenGestureEnabled`, shared transitions
của Reanimated ở SDK này có ổn định chưa, `react-native-screens` Fragment), Reanimated 4 (CSS-style transitions/animations mới,
entering/exiting layout animations, `useAnimatedStyle`, spring vs timing, worklet trên UI thread), `LayoutAnimation`, haptics
(expo-haptics) để tăng cảm giác native, skeleton và optimistic UI, tránh animate layout props trên JS thread.
Việc 3. Đề xuất bộ motion tối giản cho WattPrint: bảng token (duration, easing/spring, khi nào dùng), 6-10 mẫu dùng chung
(press feedback, xuất hiện danh sách, đổi số/tiền, chuyển tab, mở chi tiết, sheet/modal, loading sang nội dung, bong bóng Đang dùng,
snackbar), mỗi mẫu: công cụ rẻ nhất đạt yêu cầu, chi phí hiệu năng, cách tôn trọng reduce motion, cách kiểm trên thiết bị. Nêu rõ
cái KHÔNG nên làm. Kèm kế hoạch triển khai theo thứ tự ưu tiên (lane/ước lượng) và rủi ro, và mẫu code ngắn (không áp dụng vào src).
Kết thúc bằng worker_done.
