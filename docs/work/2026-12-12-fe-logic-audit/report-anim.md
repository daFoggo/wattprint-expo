# Chuyển động và chuyển màn WattPrint

12-12-2026 · Mã nguồn `21a00b7` · Expo 58.1.2, React Native 0.88.2, Expo Router 58.0.35, Reanimated 4.7.1, Worklets 0.13.0, Gesture Handler 3.3.0, Screens 4.31.0. Đã đối chiếu bản cài với `package.json` (dòng 13–49). Quy ước hiện có ở [hệ thiết kế](../../design-system.md), [token motion](../../design-system/DESIGN.md), [components](../../components.md) và [performance](../../performance.md).

## Ưu tiên 1. Chỉ báo tab Android

- **Nguyên nhân đã xác minh.** `src/components/floating-tab-bar.tsx` (dòng 73–101) bật hoặc bỏ `bg-muted` trên từng ô theo `state.index`. Không có chỉ báo chung, hiệu ứng khi chạm hay haptic. `src/app/(app)/(tabs)/_layout.tsx` (dòng 1–17) dùng JS Tabs, không đặt `animation`. BottomTabView.js của Router 58.0.35 mặc định `none` (dòng 144, 243). iOS dùng `NativeTabs` trong `src/app/(app)/(tabs)/_layout.ios.tsx` (dòng 1–37).
- **Đề xuất.** Đặt một pill bo tròn sau icon, `pointerEvents="none"`. Đo chiều rộng hàng trong `onLayout`, trừ padding rồi chia theo số tab. Dùng `translateX` theo vị trí tab đã chọn, tính theo hướng bố cục. Các ô hiện rộng bằng nhau nên chỉ cần trượt. Nếu ô có chiều rộng khác nhau, dùng `scaleX` trên pill để đổi bề rộng thị giác. Khởi tạo ở tab hiện tại, cập nhật ngay khi đổi kích thước hoặc hiện lại sau bàn phím. `withTiming` 150 ms cho phép đổi đích khi bấm liên tiếp. Giữ `tabPress`, `tabLongPress`, `defaultPrevented` và `accessibilityState.selected`.
- Dùng phản hồi nhấn tại chỗ qua ripple hoặc trạng thái pressed có sẵn. Thử một nhịp Android `performAndroidHapticsAsync(AndroidHaptics.Segment_Tick)` khi thao tác chạm thực sự đổi tab. Bấm lại tab đang chọn, hủy chạm, Back và đổi route bằng chương trình không phát nhịp. Điều hướng chạy ngay cả khi rung bị tắt hoặc thiết bị thiếu bộ rung. SDK 58 liệt kê `expo-haptics` ~58.0.8 trong bundledNativeModules.json. App chưa cài gói này, nên haptic cần bản native build mới. [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/), [Android Haptics](https://developer.android.com/develop/ui/views/haptics/haptics-principles).

## Ưu tiên 2. Giữ màn và nội dung khi điều hướng

| Bằng chứng | Hành động đề xuất |
| --- | --- |
| **Vòng đời JS Tabs.** Router cài đặt gọi `usePreloadPlaceholderRoutes` với `lazyByDefault: true` trong createBottomTabNavigator.js (dòng 47–55). BottomTabView.js (dòng 116, 238–293) render các route đã có key và mặc định `detachInactiveScreens=true`. Native view bị tách khi ẩn, còn cây React của tab đã vào được giữ. types.d.ts có `freezeOnBlur` nhưng ScreenFallback.js (dòng 54–61) truyền cứng `false`. | Giữ lazy và detach mặc định. Chỉ thử `lazy:false` trên một tab nếu phép đo cho thấy mount lần đầu là nút thắt và chi phí startup chấp nhận được. Thử `detachInactiveScreens=false` dưới cờ thử nghiệm khi chart lóe lúc trở lại, kiểm RAM, rồi giữ mặc định nếu không cải thiện. Khi đo thấy tab ẩn vẫn làm việc nặng, giới hạn chính công việc đó theo focus và giữ state màn. [Expo JS Tabs](https://docs.expo.dev/router/advanced/tabs/), [React Navigation Bottom Tabs](https://reactnavigation.org/docs/bottom-tab-navigator/). |
| **Dữ liệu tab.** Thống kê chờ `homeQuery`, rồi power, daily và cohort chạy song song theo `enabled`. Card spinner thấp đổi sang card chart cao. Tiền, Thiết bị và Đang dùng cũng bật query theo nhà. Mã đã có `placeholderData: keepPreviousData` cho power series, giữ đúng khoảng thời gian dữ liệu và thể hiện đang tải. | Giữ header, khoảng trống và chiều cao card ổn định. Dùng dữ liệu cache khi refetch. Chỉ dùng `keepPreviousData` giữa các khoảng đo của cùng nhà và ghi rõ khoảng đang hiển thị. Làm ấm một query có khả năng dùng tiếp sau khi màn nguồn ổn định. Tái dùng query key, `staleTime` và điều kiện quyền hiện có. `onPressIn` là cách khởi động sớm nếu đủ hữu ích. Luôn mở màn ngay khi có `onPress`. `src/screens/stats/index.tsx` (dòng 190–198, 227–250, 290–317), `src/features/stats/queries.ts` (dòng 12–18), `src/screens/money/index.tsx` (dòng 49–54), `src/screens/devices/index.tsx` (dòng 36–39), `src/screens/now/index.tsx` (dòng 47–60). [TanStack Prefetch](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching), [Paginated Queries](https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries). |
| **Chi tiết thiết bị.** Hàng gọi `router.push` trực tiếp. Detail và forecast bắt đầu khi có nhà. Alert đợi detail, còn watches đợi đủ điều kiện nhà, quyền và thiết bị. Chặng alert/watches là waterfall có thật trong mã và nằm ngoài điều kiện render nội dung chính. Detail chưa có dữ liệu thì màn tự lấy hàng từ cache để dựng tên, icon, phòng và spinner. | Giữ cùng header/card qua hai trạng thái, chỉ bổ sung phần số liệu khi response đến. Prefetch chọn lọc `deviceQuery(id)` cùng key của màn. Giữ bản tóm tắt riêng hoặc dùng `placeholderData` khi có shape phù hợp và kiểm `isPlaceholderData` trước khi bật hành động hay query phụ. Chỉ bỏ cổng phụ thuộc sau khi xác minh điều kiện quyền và phạm vi nhà. `src/screens/devices/index.tsx` (dòng 123–132), `src/screens/devices/detail.tsx` (dòng 52–75, 93–148, 168–174, 373–378). [TanStack Placeholder Data](https://tanstack.com/query/latest/docs/framework/react/guides/placeholder-query-data). |
| **Chuyển cảnh và chi phí mount.** Layout root và app chỉ ẩn header, nên push/pop dùng native `presentation: 'card'` và animation mặc định. Chart Thống kê tạo mảng dữ liệu rồi dựng Victory/Skia. Danh sách Thiết bị sort và lọc ngay trong render. Donut Đang dùng còn gọi React state mỗi frame trong 700 ms, khiến phần tính slice và SVG chạy lại. Đây là các vị trí cần đo tải JS. Clip chứng minh gián đoạn hình ảnh khi đổi trạng thái, chưa đo thời gian JS hay từng request. | Giữ Stack mặc định. Với tab, thử preset `animation: 'fade'` 150 ms của Router khi nội dung ấm, đo A/B với hiện tại. Dùng `none` khi giảm chuyển động. Chỉ thêm fade cho vùng nội dung mới nếu còn cần sau khi ổn định layout, tránh fade lặp trên toàn màn. Kiểm React commit, JS CPU, thời điểm request/response và frame timeline trước khi hoãn chart hoặc đổi detach. `src/app/_layout.tsx` (dòng 48–55), `src/app/(app)/_layout.tsx` (dòng 26), `src/components/line-chart.tsx` (dòng 135, 215), `src/screens/devices/index.tsx` (dòng 64–67), `src/screens/now/device-mix.tsx` (dòng 24–49, 61–98, 155–172). [Expo Stack](https://docs.expo.dev/router/advanced/stack/). |

**Thiết bị đã kiểm.** Pixel 8a API 37, dev build, nhà mẫu REFIT House 2. Đã quay Đang dùng → Thống kê → Tiền → Thiết bị → chi tiết → Back → Thống kê. Nền tab nhảy giữa hai ô. Thống kê hiện spinner rồi card chart làm các hàng phía dưới dời xuống. Khi trở lại Thống kê có lúc số đã hiện nhưng vùng chart còn trống. Chi tiết có một đoạn push thoáng thấy màn danh sách, tiếp theo là thẻ tóm tắt với spinner, rồi chart và số liệu. Đây là quan sát định tính. Thông báo Android có che vùng đầu màn trong một đoạn clip. Chưa thử chế độ giảm chuyển động trên Pixel và chưa đo frame time bản release.

Sau khi chuyển máy, kiểm lại trên `emulator-5554` x86, API 37, dev build, khách nhà mẫu REFIT House 2. Nền tab vẫn đổi tức thì. Mở chi tiết Washing Machine thấy thẻ tóm tắt và spinner trước khi chart xuất hiện. Chọn **7 ngày** ở Thống kê, chuyển sang Tiền rồi quay lại. Hai ảnh trước/sau đều giữ **7 ngày**, xác nhận state tab được giữ trong luồng này. Các quan sát emulator dùng để so hành vi trong cùng bản dev. Chưa dùng thời gian emulator để kết luận tốc độ trên máy thật.

## Quy tắc triển khai

- **Token.** Dùng bốn token của WattPrint. Material 3 có các mốc 150, 200 và 300 ms cùng các đường cong dùng ở đây. Apple HIG đề nghị hiệu ứng ngắn, có thể ngắt và tôn trọng Reduce Motion. Ưu tiên timing cho chuyển trạng thái. Spring chỉ hợp với phần đang theo ngón tay hoặc cần giữ vận tốc khi thả, với cấu hình không nảy. [Material Components Motion](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md?plain=1), [Apple HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md), [withTiming](https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/), [withSpring](https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/).

| Token | Thời lượng | `cubic-bezier` | Dùng cho |
| --- | ---: | --- | --- |
| `state-change` | 150 ms | (0.2, 0, 0, 1) | Chỉ báo tab, phản hồi sau nhấn và tiến trình nếu cần |
| `surface-enter` | 300 ms | (0.05, 0.7, 0.1, 1) | Sheet vào |
| `surface-exit` | 200 ms | (0.3, 0, 1, 1) | Sheet ra |
| `fade` | 200 ms | (0.2, 0, 0, 1) | Dialog, snackbar vào hoặc vùng nội dung mới |

- **Native Stack và Back.** Android đi qua `ScreenStack` và `ScreenStackFragment` của Screens. ScreenStack.kt (dòng 184–259) chọn animation mở/đóng và áp vào giao dịch Fragment. `gestureEnabled` và `fullScreenGestureEnabled` là tuỳ chọn iOS. Full-screen swipe đổi sang kiểu `simple_push` mặc định và cần thử với vùng cuộn ngang. `animationDuration` chỉ tùy chỉnh trên một số animation iOS. Dùng `presentation: 'formSheet'` khi sheet thực sự là một route. Android Predictive Back hiện tắt ở `app.json` (dòng 20) và manifest prebuild (dòng 16). Bật cờ cần rebuild và thử vuốt hủy, vuốt hoàn tất cùng Back ở sheet, detail và root. Việc thấy preview hệ thống không xác nhận pop nội bộ đã bám ngón tay. Shared element trên 4.7 còn thử nghiệm. Cờ `ENABLE_SHARED_ELEMENT_TRANSITIONS` của bản cài là `false`. [Expo Stack](https://docs.expo.dev/router/advanced/stack/), [Android Predictive Back](https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture), [Expo app config](https://docs.expo.dev/versions/latest/config/app/), [Reanimated Shared Element](https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/).
- **Chọn API theo vòng đời.** CSS-style `transition` của Reanimated cho style đổi khi view còn mount. CSS-style `animation` dùng keyframe. Khi view xuất hiện hoặc rời cây, dùng `entering` và `exiting`, khai báo builder ngoài render và kiểm parent bị unmount hoặc flatten có cắt hiệu ứng. `useAnimatedStyle` đọc shared value bằng worklet trên UI thread, phù hợp với pill có thể đổi đích. `LayoutAnimation.configureNext` áp cho lần layout tiếp theo, phạm vi rộng và ít kiểm soát theo view. Tài liệu RN có lưu ý cấu hình Android và cần kiểm trên New Architecture. Ưu tiên transform và opacity, vì layout như width, height và top vẫn có chi phí tính lại ngay cả khi chạy ngoài JS. [CSS Transitions](https://docs.swmansion.com/react-native-reanimated/docs/css-transitions/overview/), [CSS Animations](https://docs.swmansion.com/react-native-reanimated/docs/css-animations/overview/), [Entering and Exiting](https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/entering-exiting-animations/), [Worklets](https://docs.swmansion.com/react-native-reanimated/docs/guides/worklets/), [LayoutAnimation](https://reactnative.dev/docs/layoutanimation), [Reanimated Performance](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/).
- **Giảm chuyển động.** Thời lượng hiệu ứng tự viết về 0. Snackbar khai báo `ReduceMotion.System` (dòng 11–12). Builder Reanimated 4.7.1 mặc định `ReduceMotion.System` trong BaseAnimationBuilder.ts (dòng 14), nên builder của modal và sheet có mặc định theo hệ thống. Vẫn cần xác nhận toàn luồng overlay và Back trên máy. `useReducedMotion()` là ảnh chụp khi khởi động. Với toggle trong phiên, đọc `AccessibilityInfo.isReduceMotionEnabled()` và nghe `reduceMotionChanged` cho JS Tabs, CSS-style và animation tự viết. `DeviceMix` và Wappi avatar đọc lúc effect bắt đầu, chưa nghe thay đổi. [Reanimated Accessibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/), [useReducedMotion](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/), [AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo).
- **Phản hồi dữ liệu.** Giữ cache thấy được khi tải lại. Dùng khung tĩnh đúng kích thước ở lần tải đầu, và duy trì thông báo loading/error/offline. Optimistic UI chỉ dùng cho tác vụ đảo ngược được và có lỗi/rollback, như đánh dấu đã đọc hiện có trong `src/features/notifications/hooks/use-inbox-mutations.ts` (dòng 13, 42). Giá tiền, công suất và tiến độ hiển thị số đã có căn cứ. [TanStack Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates).

## Mẫu dùng chung

RM là chế độ giảm chuyển động. Mỗi phép kiểm ở cột cuối chạy với RM bật và tắt.

| Luồng | Công cụ và chi phí | RM và kiểm trên thiết bị |
| --- | --- | --- |
| Nhấn | Ripple Android hoặc trạng thái pressed sẵn có. Chi phí thấp, không cần worklet. | Giữ trạng thái nhấn tĩnh khi RM. Bấm nhanh, kéo ngón ra khỏi nút, kiểm TalkBack và nhấn phím. |
| Chỉ báo và nội dung tab | Một pill `translateX` trên UI thread. Chỉ thử fade native driver của JS Tabs khi màn đã ấm. Fade chồng hai màn nên cần đo overdraw. | Pill nhảy đích, tab `none`. Bấm liên tiếp các tab xa nhau, Back, bàn phím, xoay máy và xác nhận state màn được giữ. |
| Danh sách | Hàng render bình thường. Khi đổi cả nhóm và layout ổn định, cân nhắc một fade của nhóm. Chi phí một view, tránh tăng số animation theo số hàng. | Hiện ngay. Cuộn mạnh, quay lại màn, lọc nhanh và kiểm hàng tái sử dụng không replay. |
| Đổi số, tiền và tiến trình | Text cập nhật ngay với chữ số đồng độ rộng. `ProgressFilledTrack` hiện đổi kích thước theo %. Nếu cần, một fill `scaleX` neo đầu thanh với timing 150 ms. | Nhảy tỷ lệ, giữ giá trị thật cho a11y. Thử 0%, 100%, cập nhật liên tiếp, tiền nhiều chữ số và hướng RTL. `src/screens/now/plan-card.tsx` (dòng 28–38), `src/screens/money/index.tsx` (dòng 55–63). |
| Mở detail | Native push và pop, header/card từ cache. Chỉ trả giá render chart và query cần cho lần mở. | Tôn trọng OS, kiểm và cân nhắc `animation:'none'` nếu cần. So cùng thiết bị khi cache miss/hit, Back trước lúc dữ liệu đến và bấm hai hàng liền nhau. |
| Sheet và dialog | Sheet hiện slide 280/220 ms và backdrop 200 ms. Dùng transform trên panel con để tách khỏi drag của parent. Dialog hiện zoom rồi fade 200 ms, đề xuất fade 200 ms. Chi phí một panel và backdrop. | Hiện hoặc ẩn ngay, giữ drag trực tiếp nếu hỗ trợ. Kiểm Back, tap backdrop, kéo hủy, focus, bàn phím và đóng ngay sau mở. `src/components/ui/actionsheet/index.tsx` (dòng 42–58, 231–236), `src/components/ui/modal/index.tsx` (dòng 71–99). |
| Loading sang nội dung | Cache rồi khung tĩnh đúng chiều cao. Fade riêng vùng mới nếu cần, tối đa một lớp. `LoadingState` hiện dùng spinner và nhãn a11y. | Thay ngay trong cùng khung. Thử mạng chậm và offline, header và vị trí cuộn giữ nguyên, không lóe trạng thái trống. `src/components/states/loading-state.tsx` (dòng 11–21). |
| Đang dùng | Donut và bong bóng giá trị theo lát hiện cập nhật trực tiếp sau chạm. Bỏ draw-in JS 700 ms trước, cân nhắc fade 200 ms ở một wrapper nếu vẫn cần. | Hiện vòng và bong bóng ngay. So vào tab lần đầu, lần quay lại, đổi Hôm nay/7 ngày và chạm từng lát. `src/screens/now/device-mix.tsx` (dòng 24–49, 125–146, 179–187). |
| Snackbar | Giữ fade 200/150 ms. Kiểm wrapper còn sống đủ lâu để chạy exit vì host hiện trả `null` khi hết message. Một animated view. | Dùng `ReduceMotion.System`, giữ `accessibilityLiveRegion="polite"`. Kiểm timeout, hai thông báo liên tiếp và khi vượt qua tab bar. `src/components/snackbar.tsx` (dòng 11–12, 23–39). |

## Thứ tự và phép kiểm

| Thứ tự | Lane và ước lượng | Rủi ro và tiêu chí |
| --- | --- | --- |
| 1. Pill, phản hồi nhấn và RM trên Android | M, 0,5–1 ngày. Haptic đi sau, L nếu cần sửa `app.json` hoặc native config, thêm khoảng 0,5–1 ngày cho build và kiểm. | Đích pill đúng khi chạm nhanh, đổi bề rộng, Back và bật RM. Haptic chỉ xảy ra khi đổi tab hợp lệ. |
| 2. Ổn định Thống kê và detail, rồi A/B fade tab | M riêng từng màn, 1–2 ngày tổng. | Cache sai scope, request thừa, RAM khi giữ native view. Kiểm lạnh/ấm và vòng đổi tab nhanh, đo lúc chạm → thấy màn → thấy dữ liệu. So A/B trên cùng máy và build. Nếu công bố hiệu năng, dùng release, từ 5 lượt mỗi nhóm và ghi median cùng min/max theo `docs/performance.md`. |
| 3. Sheet/dialog, donut, snackbar | M theo từng thay đổi hành vi, 0,5–1,5 ngày tổng. | Đóng sheet mất focus, exit bị cắt hoặc lớp phủ chặn chạm. Kiểm Back và RM trước khi gom token dùng chung. |
| 4. Predictive Back | L vì cờ trong `app.json`, 0,5–1 ngày khảo sát native build. | Kiểm riêng back-to-home, pop detail, keyboard/sheet, hủy vuốt và nút Back. Báo theo từng luồng. |

Mẫu thử pill dùng tọa độ của ô đã đo, trong cùng hệ tọa độ với hàng tab.

```tsx
import { useEffect } from 'react';
import Animated, {
	Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

const PillView = withUniwind(Animated.View);

function TabPill({ x, width, reduce }: { x: number; width: number; reduce: boolean }) {
	const offset = useSharedValue(x);
	useEffect(() => {
		offset.set(reduce ? x : withTiming(x, {
			duration: 150,
			easing: Easing.bezier(0.2, 0, 0, 1),
			reduceMotion: ReduceMotion.System,
		}));
	}, [offset, reduce, x]);
	const style = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

	return (
		<PillView pointerEvents="none" className="bg-muted absolute left-0 h-10 rounded-full"
			style={[{ width }, style]} />
	);
}
```

## Tránh

Tránh shared element thử nghiệm, stagger cả danh sách, shimmer lặp, đếm số tiền, đổi layout mỗi frame, fade cả Stack và nội dung chồng nhau, prefetch cả năm tab lúc startup và chờ animation hoặc mạng rồi mới điều hướng.

## Nguồn kiểm tra cục bộ

- Router 58.0.35. Trong build/react-navigation/bottom-tabs, xem navigators/createBottomTabNavigator.js, views/BottomTabView.js, views/ScreenFallback.js và TransitionConfigs/TransitionSpecs.js. Native Stack có trong build/react-navigation/native-stack/views/NativeStackView.native.js.
- Reanimated 4.7.1. Xem BaseAnimationBuilder.ts, Slide.ts và staticFlags.json của bản cài. Sheets dùng `SlideInDown` và `SlideOutDown` hiện cập nhật `originY`. Đổi sang `translateY` trên panel con để đi theo quy tắc motion trong hệ thiết kế.

