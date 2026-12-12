# Nghiên cứu A: audit hiệu năng app Expo so với chuẩn dự án

Chỉ đọc và đo, KHÔNG sửa code trong `src`, không commit. Báo cáo: `report-perf.md` (cùng thư mục). Tiếng Việt, ngắn.
Repo: `D:\Dev_Projects\project-wattprint\wattprint-expo`. Chuẩn dự án: `docs/performance.md`, `docs/data-fetching.md`,
`docs/client-state.md`, `docs/components.md`, `AGENTS.md`. Web đối chiếu (cách web tối ưu): `wattprint-nextjs/apps/dashboard`
(cache, staleTime, prefetch, bundle).

Việc 1. Soát tuân thủ từng mục của `docs/performance.md` (Lists, Images, Data và re-renders, Cold start, Hermes/React
Compiler, Bundle, Anti-patterns, Checklist). Mỗi mục: ĐẠT / LỆCH / CHƯA KIỂM, kèm `file:dòng` bằng chứng (grep thật:
FlatList/ScrollView.map, FlashList thiếu `keyExtractor`/estimated, ảnh không dùng expo-image, inline object/function trong
list item, query thiếu `select`/`staleTime`, `useEffect` fetch tay, store subscribe cả object, bundle import nặng, v.v.).
Việc 2. Điểm nóng: liệt kê các màn nặng nhất (Đang dùng, Thống kê, Thiết bị, Wappi chat, Tiền) và nêu lý do nghi ngờ
(số query mount cùng lúc, waterfall, chart svg re-render, SSE cập nhật state mỗi chunk, ảnh/lottie lớn, danh sách dài).
Việc 3. Đo thật nếu làm được an toàn: điện thoại Pixel 8a (adb serial `3C081JEKB17021`, luôn `adb -s`) đang chạy bản dev.
Dùng `adb shell dumpsys gfxinfo com.dafoggo.wattprint.dev` (reset rồi cuộn màn, đọc janky frames), `adb shell am start -W`
(cold start), dung lượng APK/bundle (`npx expo export --platform android` vào thư mục tạm nếu cần, rồi xoá). Chú ý bản dev
chậm hơn release: ghi rõ số đo là của bản dev, không kết luận tuyệt đối. Không cài/gỡ app, không đổi dữ liệu.
Việc 4. Cách app thường audit hiệu năng (React Native/Expo): tóm tắt quy trình chuẩn (release build, React Native
DevTools/Profiler, Perfetto/systrace, JS thread vs UI thread FPS, Flashlight, Sentry/Firebase Performance, bundle
analyzer `expo-atlas`) và đề xuất bộ audit lặp lại được cho dự án này. Dẫn nguồn là tài liệu chính thức (Expo, React Native,
Reanimated, Shopify FlashList), chỉ link thật bạn đã mở được; không bịa URL.
Đầu ra: bảng phát hiện (mã PERF-nn, mức MUST/SHOULD/MINOR, bằng chứng, cách sửa ngắn, ước lượng tác dụng), rồi đề xuất bộ
đo chuẩn. Kết thúc bằng worker_done.
