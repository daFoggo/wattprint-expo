# Audit hiệu năng Expo ngày 2026-12-12

HEAD lúc bắt đầu là `21a00b7`, Expo 58.1.x, React Native 0.88.2, FlashList 2.3.2. Đối chiếu [Performance](../../performance.md),
[Data fetching](../../data-fetching.md), [Client state](../../client-state.md),
[Components](../../components.md) và [AGENTS.md](../../../AGENTS.md).

## Tuân thủ chuẩn dự án

| Mục | Kết quả | Bằng chứng và phần còn thiếu |
| --- | --- | --- |
| Đo trước (§1, §8) | CHƯA KIỂM | Thiết bị chỉ có bản dev. Xem mẫu đo bên dưới. Chưa có baseline release hay React Profiler. |
| Lists (§2) | LỆCH | Thiết bị và Thông báo dựng hàng bằng `ScrollView` + `.map` trên tập dữ liệu không giới hạn ở client (`src/screens/devices/index.tsx:64-139`, `src/screens/devices/device-list.tsx:29`, `src/screens/notifications/index.tsx:176-235`). Hộp Cảnh báo đã ảo hóa bằng `SectionList` nhưng có thể nối nhiều trang (`src/screens/alerts/index.tsx:153-195`). Hai FlashList Wappi đều có `keyExtractor` khai báo ngoài, xử lý tap khi bàn phím mở. Thread dùng `getItemType`, `startRenderingFromBottom` và `useMappingHelper` (`src/screens/wappi/workspace.tsx:51-53,357-365`, `src/screens/wappi/conversation-sheet.tsx:89,135-140`, `src/screens/wappi/chat-thread.tsx:58,125`). FlashList v2 đã bỏ `estimatedItemSize`. |
| Images (§3) | ĐẠT | Hai điểm dùng `expo-image` có kích thước cố định, nằm ở thanh tab và đăng nhập (`src/components/floating-tab-bar.tsx:12,29`, `src/screens/auth/google-mark.tsx:5-17`). Không thấy ảnh bitmap trong hàng FlashList. `recyclingKey` và `cachePolicy` cho hàng ảnh chưa áp dụng. Chưa đo giải mã ảnh. |
| Data và re-renders (§4) | LỆCH | Mặc định 30 giây, `home`/thời tiết 5 phút. Thiết bị, hóa đơn và thống kê phần lớn kế thừa mặc định (`src/lib/query-client.ts:8-17`, `src/features/household/queries.ts:12-17`, `src/features/weather/queries.ts:6-10`, `src/features/devices/queries.ts:10-20`, `src/features/billing/queries.ts:12-37`). Chi tiết thiết bị đã vẽ preview từ row cache, phần dữ liệu đầy đủ vẫn chờ detail query (`src/screens/devices/detail.tsx:93-139`). Thống kê giữ dữ liệu cũ khi đổi khoảng (`src/features/stats/queries.ts:15-19`). Quét `select:` chưa thấy query dùng phép chiếu. Có thể thử `select` ở nơi chỉ đọc một phần, như avatar hồ sơ (`src/screens/app-header/index.tsx:46-55`). Chưa ghi được request hay commit theo từng lần đổi tab. |
| Cold start (§5) | ĐẠT về mã | Theme áp trước render, splash chờ session gate có timeout 3 giây (`src/app/_layout.tsx:19-39`, `src/hooks/use-session-gate.ts:6-7,24-28`). Stack đã đăng nhập mount `homeQuery` và `PushNotifications` (`src/app/(app)/_layout.tsx:11-28`). Chưa kiểm màu khung đầu trên release. |
| Hermes và Compiler (§6) | ĐẠT về cấu hình | Hermes và New Architecture bật (`android/gradle.properties:44-48`). `app.json:133-135` bật Compiler, Expo export báo `React Compiler enabled` và tạo `.hbc`. Chưa kiểm mã biến đổi từng component. |
| Bundle (§7) | CHƯA KIỂM | Có tổng dung lượng export. Chưa dùng Atlas để quy byte cho Victory, Skia, SVG và Wappi (`src/components/line-chart.tsx:2-5`, `src/features/copilot/components/wappi-avatar.tsx:3-14`). Nguồn lớn nhất trong nhóm asset export là font Material Symbols. |
| Anti-patterns và Checklist | LỆCH | Lệch ở danh sách tăng trưởng và `staleTime` theo query. Quét `console.*`, `useEffect`, `fetch(` và `use*Store()` ngoài test. Không thấy `console.*`, fetch dữ liệu màn hình trong effect hay hook Zustand subscribe cả store. HTTP và OAuth gọi ở `src/lib/http.ts:167` và `src/lib/auth-service.ts:113`. Ví dụ selector ở `src/app/_layout.tsx:33`. Query cache ở bộ nhớ. |

## Đổi tab và mở màn stack

Android dùng `expo-router/js-tabs` với thanh tab riêng, bấm gọi `navigateToTab` (`src/app/(app)/(tabs)/_layout.tsx:1-16`,
`src/components/floating-tab-bar.tsx:74-89`). Trong Expo Router đã cài, `lazyByDefault: true`, route chưa thăm là
placeholder. Tab đã thăm giữ React tree. Native screen bị detach khi mờ, `freezeOnBlur: false` và animation mặc định
`none`. App không đặt `unmountOnBlur`, và kiểu của JS tabs bản này cũng không cung cấp tùy chọn đó. Stack dùng mặc định
Expo Router (`src/app/(app)/_layout.tsx:26`). Kiểm chứng trong `node_modules/expo-router/build`:
`node_modules/expo-router/build/react-navigation/bottom-tabs/navigators/createBottomTabNavigator.js:55`,
`node_modules/expo-router/build/standard-navigation/usePreloadPlaceholderRoutes.js:18-30`, `node_modules/expo-router/build/react-navigation/bottom-tabs/views/BottomTabView.js:116,241-294`,
`node_modules/expo-router/build/react-navigation/bottom-tabs/views/ScreenFallback.js:60`.

Lần đầu gồm mount React tree và fetch các key cần làm mới. Lần quay lại thường dùng cây đã mount. Chuyển tab không kích
hoạt `focusManager` của TanStack Query như khi app trở lại foreground (`src/hooks/use-app-state-focus.ts:6-9`). Native
view vẫn phải gắn lại, và observer còn sống có thể nhận dữ liệu hay invalidation. Vì vậy cần tách thời gian hiển thị,
React commit và mạng trước khi thay cấu hình navigator.

| Màn | Query bật khi vào và công việc trên đường render |
| --- | --- |
| Đang dùng | `home` → 8 query thường, 6 query nhà daily. Nhóm con có thể bắt đầu song song khi biết nhà. Recent alerts tuần tự qua mọi trang mở để tính tổng và lấy 5 mục (`src/screens/now/index.tsx:47-61`, `src/features/alerts/queries.ts:56-68`). Donut SVG từ dữ liệu thiết bị (`src/screens/now/device-mix.tsx:76-77,149-178`). |
| Thống kê | `home` → 3 query thường, 2 query nhà daily. `powerSeries` và `dailyStats` đều có nhánh gọi nhiều endpoint (`src/screens/stats/index.tsx:192-198`, `src/features/stats/api.ts:66-120`). `LineChart` dùng Victory/Skia, `BarChart` dùng `View`. Hai đường render tạo mảng mới từ dữ liệu (`src/screens/stats/index.tsx:106-107,165-166`, `src/components/line-chart.tsx:215-235`, `src/components/bar-chart.tsx:35-42`). Icon dùng SVG. |
| Thiết bị | `home` → 2 query. Mỗi render danh sách sắp xếp, lọc, tính tổng và dựng mọi hàng. Mỗi hàng có formatter, icon và handler inline (`src/screens/devices/index.tsx:36-39,64-73,125-131`, `src/screens/devices/device-list.tsx:29-69`). Mở chi tiết có `home` + 4 query khi có ID và nhà, thêm tối đa 2 theo điều kiện (`src/screens/devices/detail.tsx:52-73`). |
| Wappi | `home` → consent khi mở tab trống. Tin nhắn chờ ID, history chờ mở sheet, watches chờ widget phù hợp (`src/screens/wappi/index.tsx:18-26`, `src/screens/wappi/workspace.tsx:60-81`, `src/features/copilot/queries.ts:17-20`). Avatar SVG chạy JS khoảng 30 lần/giây khi tab trống có focus. Khi chat, mỗi event SSE hợp lệ cập nhật lượt chat và có thể tạo lại mảng tin nhắn, props FlashList và widget (`src/features/copilot/components/wappi-avatar.tsx:24,48-82`, `src/features/copilot/hooks/use-chat.ts:62-66,103-124`, `src/screens/wappi/workspace.tsx:240-250,349-365`). Export có ảnh tab Wappi 928 B, phiên bản này dùng SVG cho avatar. |
| Tiền điện | `home` → 4 query. Khung chính chờ `runningBill`. Phân tích bậc giá và `TierLadder` SVG render khi bill có dữ liệu (`src/screens/money/index.tsx:49-55,80-89,185`, `src/features/billing/components/tier-ladder.tsx:73-135`). Stack Dự báo có 6 observer, phần lớn đọc chung cache tab (`src/screens/money/forecast.tsx:60-69`). |

Số trên đếm query theo mã, trước cache, retry và các request bên trong `queryFn`. Với `AppHeader`, còn observer cho inbox
và hồ sơ, `home` đọc cùng key với layout/màn (`src/screens/app-header/index.tsx:25,49,75`). Các lượt cùng key dùng chung
cache. Chưa có bằng chứng chart nào thực sự vẽ lại ở mọi lần đổi tab hoặc JS thread là nguyên nhân chung.

## Số đo dev

**Pixel 8a, Android 17 (`3C081JEKB17021`)**. `am start -S -W` mở app dev qua Metro, `LaunchState: COLD`, `TotalTime`
**1.262 ms** (n=1). Một snapshot `gfxinfo` tích lũy ghi **34/1.107** frame janky (3,07%). Điện thoại chuyển foreground
trong lúc đo. Dừng thao tác tự động, giữ snapshot này như số chung của phiên, rồi chuyển sang emulator theo yêu cầu.

**Emulator `emulator-5554`, Android 17 x86_64, 60 Hz**. App dev `1.0.0`, guest, nhà mẫu REFIT House 2, Metro ở
`10.0.2.2:11094`. Mọi lệnh adb chỉ định serial. Pass 1 đo thời gian đồng hồ host từ lúc gọi `input tap` tới ảnh
`screencap` đầu tiên có vùng nội dung giữa màn đổi. Mỗi ảnh mất **362–541 ms** để lấy và phân tích. Mốc này là proxy
thô cho thay đổi hiển thị, gồm overhead ADB và có thể bắt gặp loading. Chưa có React mount/commit time. Pass 2 chạy
lại mà không chụp, dùng `dumpsys gfxinfo com.dafoggo.wattprint.dev reset`, bấm tab, chờ 2 giây rồi đọc `gfxinfo`.

| Tab đích | Đổi nội dung đầu / quay lại (ms) | Janky frame đầu / quay lại | p95 frame đầu / quay lại (ms) |
| --- | --- | --- | --- |
| Đang dùng | startup riêng / 1.300 (1.216–1.385) | startup riêng / 22/36 | — / 85 (69–93) |
| Thống kê | 1.330 / 934 (913–1.039) | 7/37 / 18/58 | 150 / 85 (77–105) |
| Tiền điện | 1.386 / 887 (878–975) | 7/23 / 13/54 | 125 / 81 (65–85) |
| Thiết bị | 1.338 / 889 (887–908) | 4/4 / 12/53 | 150 / 53 (34–61) |
| Wappi | 1.564 / 855 (837–914) | 16/18 / 63/65 | 89 / 77 (61–150) |

Mỗi lượt đầu n=1 sau cold start cho mỗi pass. Quay lại n=3, hiển thị median (min–max), frame cộng từ ba cửa sổ.
Tiền, Thiết bị và Wappi đã hưởng cache từ các màn vào trước trong cùng process. Trên stack Chi tiết thiết bị, mở lần
đầu **16/55** frame janky, p95 **77 ms**, mở lại **5/31**, p95 **42 ms** (n=1 mỗi ca). Cuộn Đang dùng hai chiều,
**23/97**, p95 **40 ms** (n=1). Wappi đang ở màn trống có avatar chuyển động. Mẫu Thiết bị đầu chỉ có bốn frame.
Các số trên dành cho so sánh thăm dò trong cùng emulator dev. Metro chạy trên worktree dùng chung. Các thay đổi song song
ở Thiết bị và Tiền điện xuất hiện trong lúc audit, nên không cố định được SHA của bundle đang chạy cho mọi lượt.

Emulator cold start vào activity có median **1.842 ms** (1.702–2.174 ms, n=5). `TotalTime` kết thúc ở khung đầu Android.

**JS thread.** Một lượt `atrace -t 16 -a com.dafoggo.wattprint.dev sched gfx view input` trên emulator dev cho thấy
thread `mqt_v_js` chính được chạy **1.037/1.625 ms** sau tap Thống kê và **1.407/1.553 ms** sau tap Wappi. UI thread
dùng lần lượt **600 ms** và **631 ms** trong các cửa sổ tương ứng. Các thread có thể chạy song song. Đây là CPU time
từ `sched_switch`, gồm cả khoảng chờ sau tap, với tracing đang bật. Nó cho thấy JS bận trong lượt này. Chưa xác định
đoạn JS chặn commit hay khung hình nào trễ vì JS. Kết quả phù hợp với việc mount chart hoặc chạy avatar, cần Profiler
để quy cho component và FrameTimeline để gắn với từng frame.

APK cài sẵn trên Pixel 8a có `base.apk` **134.921.598 B** (`pm path` và `stat -c %s`). Expo export Android tại commit audit
tạo **9.116.805 B** Hermes bytecode, **996.185 B** asset (29 tệp, font Material Symbols **971.796 B**) và **2.005 B** metadata.
Lệnh tương đương `node node_modules/expo/bin/cli export --platform android --output-dir <temp>`. Đã xóa thư mục export.
Đây là kích thước tệp thô. APK debug và bytecode export là hai phép đo riêng, chưa đo AAB hoặc kích thước tải release.

## Phát hiện và ưu tiên

| Mã | Mức | Bằng chứng | Cách sửa thử và tác dụng dự kiến |
| --- | --- | --- | --- |
| PERF-01 | MUST | Chưa có baseline release và trace đồng bộ. Android jank chưa quy được cho JS, UI thread, RenderThread hay GPU. | Đo theo quy trình bên dưới trước khi đổi navigator. Định được đoạn chậm và tránh tối ưu nhầm. |
| PERF-02 | SHOULD | `src/screens/devices/index.tsx:64-139`, `src/screens/devices/device-list.tsx:29-69`, `src/screens/notifications/index.tsx:176-235`. | Dùng FlashList v2 khi kích thước dữ liệu thật vượt ngưỡng dự án, giữ header, key và refresh. Giảm số hàng từ toàn bộ danh sách xuống cửa sổ hiển thị, ít lợi với danh sách nhỏ. |
| PERF-03 | SHOULD | `src/screens/now/index.tsx:47-61`, `src/features/alerts/queries.ts:56-68`. | Tách request phụ khỏi đợt paint đầu. Đo vòng phân trang, rồi cân nhắc API trả tổng mục hợp lệ kèm 5 mục mới. Giảm số request tuần tự khi có nhiều trang. |
| PERF-04 | SHOULD | `src/screens/devices/detail.tsx:52-73,93-139`, `src/features/devices/queries.ts:10-20`. | Giữ preview hiện tại. Đo phần chờ sau preview và chỉ prefetch detail khi có tín hiệu ý định mở rõ. Có thể đưa dữ liệu đầy đủ lên sớm hơn tối đa một lượt mạng khi prefetch trúng. |
| PERF-05 | SHOULD | `src/features/copilot/hooks/use-chat.ts:103-124`, `src/features/copilot/components/wappi-avatar.tsx:57-67`, `src/screens/wappi/workspace.tsx:240-250`. | Profile riêng idle và stream. Nếu commit dày, gộp cập nhật text SSE theo frame và luôn flush trạng thái cuối. Giảm commit khi có nhiều event trong một frame. |
| PERF-06 | SHOULD | `src/screens/stats/index.tsx:106-107,165-166`, `src/components/line-chart.tsx:215-235`, `src/features/billing/components/tier-ladder.tsx:73-135`. | Nếu Profiler thấy chart dựng lại với dữ liệu giữ nguyên, giữ đầu vào ổn định và tách chart khỏi trạng thái phụ. Tác dụng dự kiến là giảm lần dựng chart khi observer khác cập nhật. |
| PERF-07 | MINOR | `src/screens/wappi/conversation-sheet.tsx:135-140`, `src/screens/wappi/workspace.tsx:240-250,357-365`, `src/features/billing/queries.ts:12-37`. | Chỉ ổn định callback khi thấy row commit thừa. Tách thời hạn cache theo độ tươi nghiệp vụ, ví dụ lịch sử bill và bill đang chạy. Có thể giảm refetch khi stack mount với cache stale. |

## Đối chiếu dashboard web

Trong `wattprint-nextjs/apps/dashboard`, next.config.ts:43–44,58 bật Cache Components, partial prefetch và tối ưu import
Tabler. lib/dal.ts:27–29 đặt cache phiên riêng 300 giây cho `stale` và `revalidate`. features/energy/queries.ts:41–53
dùng React `cache()` để khử trùng lặp trong request và `Promise.all` cho dữ liệu độc lập. Không thấy TanStack `staleTime`
trong dashboard. components/layout/sidebar/nav-tree.tsx:121 truyền cờ prefetch cho Link, còn
components/layout/header/crumb-menu.tsx:18–20 prefetch lúc mở menu. Wappi tách module bằng `next/dynamic`
(features/copilot/components/copilot-panel.tsx:16). App có thể thử cùng nguyên tắc cache theo độ tươi và prefetch theo
ý định, rồi dùng Atlas đo phần JS và APK riêng trước khi đổi cách nạp module.

## Checklist đo lặp lại

1. Dùng release nhúng bundle trên Pixel, tắt Metro. Giữ cùng commit A/B, nhà mẫu, tài khoản, mạng, refresh rate và tập dữ
   liệu. Ghi n≥10 cho cold start, n≥5 cho mỗi ca khác và xen kẽ A/B. Lưu median, min–max, số frame và tỷ lệ jank.
2. Dùng `am start -S -W` đo TTID. Đo thêm đến mốc nội dung chính sẵn sàng. Chạy lượt đầu sau force-stop, lượt quay lại lúc
   cache fresh và lúc stale, push/pop chi tiết thiết bị và thống kê, scroll danh sách dài và Wappi đang stream. Reset
   `dumpsys gfxinfo` trước mỗi ca. Dùng Flashlight với kịch bản UI cố định nếu cần lặp trên CI. [Android startup](https://developer.android.com/topic/performance/issues/launch-time), [Flashlight](https://github.com/bamlab/flashlight).
3. Trong dev, dùng React Native DevTools Profiler/Performance và Network. Đánh dấu tap, đếm mount/update commit cho màn,
   chart và row, ghi số GET, cache hit và waterfall. Trên release dùng Perfetto FrameTimeline, `sched`, UI thread,
   RenderThread và JS/Hermes để phân biệt JS FPS với UI FPS. Systrace là lựa chọn cũ. [React Native DevTools](https://reactnative.dev/docs/0.88/react-native-devtools), [Perfetto FrameTimeline](https://perfetto.dev/docs/data-sources/frametimeline).
4. Dùng Expo Atlas ở checkout tạm để tìm module/import lớn, ghi byte Hermes, asset và size APK/AAB theo ABI. Nếu cần theo
   dõi sau phát hành, lấy mẫu trace cho startup, navigation và HTTP qua Sentry hoặc Firebase Performance. [Expo Atlas](https://docs.expo.dev/guides/analyzing-bundles/), [Sentry React Native](https://docs.sentry.io/platforms/react-native/tracing/), [Firebase Performance](https://firebase.google.com/docs/perf-mon).

## Anti-patterns

- Lấy phần trăm từ một cửa sổ ít frame làm kết luận release. Dùng `gfxinfo` để theo dõi frame Android, đo JS riêng bằng trace.
- Bật eager mount mọi tab, thêm memo đồng loạt hoặc persist toàn bộ cache khi chưa có profile xác định chi phí.

## Nguồn bổ sung

- [React Native Performance](https://reactnative.dev/docs/performance), [Reanimated Performance](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/), [FlashList Performance](https://shopify.github.io/flash-list/docs/fundamentals/performance/), [FlashList v2](https://shopify.github.io/flash-list/docs/v2-changes/).
- [Expo Image](https://docs.expo.dev/versions/latest/sdk/image/), [Expo React Compiler](https://docs.expo.dev/guides/react-compiler/).
