# Ứng dụng di động WattPrint (Expo)

Nhóm phát triển ứng dụng Android WattPrint bằng Expo và React Native. Ứng dụng cung cấp các tính năng của bảng điều khiển web và gửi thông báo điện thoại qua Firebase Cloud Messaging (FCM).

## Vị trí trong hệ thống

Ứng dụng gọi API qua cổng Envoy tại `https://api-wattprint.ript.vn/api/v1`. Keycloak xác thực người dùng tại `https://auth-wattprint.ript.vn/realms/wattprint`. Hai địa chỉ mặc định nằm trong `src/env.ts`.

- Ứng dụng đăng nhập qua Keycloak bằng OIDC Authorization Code kèm PKCE. Ứng dụng lưu refresh token trong `expo-secure-store` và giữ access token trong bộ nhớ. Client HTTP thử làm mới phiên khi nhận mã 401. Màn đăng nhập có chức năng quên mật khẩu và mở nhà demo. Nguồn: `src/lib/auth/service.ts` và `src/lib/http.ts`.
- Expo Router dùng `Stack.Protected` để bảo vệ nhóm màn hình yêu cầu đăng nhập. Người dùng chưa có nhà thấy màn `NoHome`. Thanh điều hướng có năm tab: Đang dùng, Thống kê, Wappi, Tiền và Thiết bị. Nguồn: `src/app`.

## Công nghệ sử dụng

Phiên bản lấy từ `package.json` và `pnpm-lock.yaml`.

| Thành phần | Phiên bản | Vai trò |
| --- | --- | --- |
| Android | Expo SDK 58, React Native 0.88.2, React 19.3, Hermes, TypeScript 6 | Bản phát triển dùng expo-dev-client. Cấu hình EAS phục vụ đóng gói bản phát hành. |
| Định tuyến | Expo Router 58 | Định tuyến theo thư mục trong `src/app` |
| Dữ liệu máy chủ | TanStack Query 5, Zod 4 | Lưu đệm và kiểm tra dữ liệu JSON |
| Trạng thái và phiên | Zustand 5, MMKV 4, expo-secure-store, expo-auth-session, expo-web-browser | Lưu tùy chọn, giữ refresh token và mở luồng Keycloak PKCE |
| Giao diện | Uniwind 1.13, Tailwind CSS 4, gluestack-ui v5, Reanimated 4 | Dùng token thiết kế, thành phần giao diện và hiệu ứng chuyển động |
| Biểu đồ và danh sách | Skia 2.14, victory-native 42, FlashList 2 | Vẽ biểu đồ điện năng và hiển thị danh sách dài |
| Thông báo và giọng nói | expo-notifications, expo-audio | Nhận thông báo FCM, ghi và phát âm thanh |
| Ngôn ngữ và kiểm thử | i18next, Jest, React Native Testing Library | Tiếng Việt, tiếng Anh và kiểm thử tự động |

## Cách chạy trên thiết bị thật Pixel 8a

Quy trình dùng bản dev build của ứng dụng. Xem [hướng dẫn kiểm tra trên thiết bị](../../AGENTS.md#device-verification) và [cách thiết lập dự án](../../README.md#setup).

Yêu cầu trên Windows: `LongPathsEnabled=1`, Android SDK CMake 4.x, JDK 17, biến `ANDROID_HOME` và biến `CMAKE_POLICY_VERSION_MINIMUM=3.5` khi build native. Thiết bị kiểm chứng là Pixel 8a với serial `3C081JEKB17021` và application id bản dev `com.dafoggo.wattprint.dev`.

```powershell
pnpm install
$env:CMAKE_POLICY_VERSION_MINIMUM='3.5'
pnpm android
```

Khi bản dev build đã có trên máy và chỉ đổi mã JavaScript, chạy Metro và chuyển tiếp cổng qua `adb`:

```powershell
adb -s 3C081JEKB17021 reverse tcp:11094 tcp:11094
npx expo start --dev-client --port 11094
```

Nếu đặt `EXPO_PUBLIC_API_URL` và `EXPO_PUBLIC_KEYCLOAK_URL` trong `.env` trỏ tới stack Docker Compose chạy cục bộ ở repo wattprint-fastapi, mở thêm hai cổng chuyển tiếp:

```powershell
adb -s 3C081JEKB17021 reverse tcp:21093 tcp:21093
adb -s 3C081JEKB17021 reverse tcp:21095 tcp:21095
```

Khi bỏ trống `.env`, ứng dụng gọi API và Keycloak production theo cấu hình trong `src/env.ts`.

Mở lại ứng dụng bằng deep link và kiểm tra log không có dòng lỗi `E`:

```powershell
adb -s 3C081JEKB17021 shell "am start -p com.dafoggo.wattprint.dev -a android.intent.action.VIEW -d 'wattprint-dev://?__expo_url=http%3A%2F%2Flocalhost%3A11094&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'"
adb -s 3C081JEKB17021 logcat -d ReactNativeJS:V *:S
```

Dừng Metro sau khi kiểm xong. Nếu dùng emulator `Medium_Phone_API_37.0` (`emulator-5554`), thay `localhost:11094` bằng `10.0.2.2:11094` và build riêng bản x86 vì gói x86 không cài được trên Pixel 8a (ARM).

### Tài khoản demo

Trong môi trường cục bộ, khởi động stack Docker Compose của wattprint-fastapi rồi chạy `uv run python -m scripts.seed_demo_homes` từ thư mục `services/core` của repo đó. Dùng mật khẩu `DEMO_PASSWORD` đã cấu hình cho tài khoản demo. Trên ứng dụng, chọn **Xem nhà demo** để vào bằng phiên khách.

| Vai trò | Tài khoản hoặc cách vào | Phạm vi trên ứng dụng |
| --- | --- | --- |
| Chủ nhà (`owner`) | `refit.house2@wattprint.local` | Xem đủ số liệu, sửa thông tin nhà, quản lý thành viên, tạo mã mời, xóa lịch sử |
| Thành viên đủ giờ (`member`, `full`) | `refit.house2.member@wattprint.local` | Xem đủ số liệu và danh sách thiết bị, không sửa nhà hay quản lý thành viên |
| Thành viên theo ngày (`member`, `daily`) | `refit.house2.daily@wattprint.local` | Màn Đang dùng hiển thị dữ liệu theo ngày |
| Khách xem (`viewer`, khách demo) | Chọn **Xem nhà demo** ở màn đăng nhập | Xem nhà trong phiên khách 24 giờ qua `POST /demo/homes/{key}/guest/mobile` |

## Tính năng dùng API

Mỗi tính năng lấy dữ liệu qua mô-đun API tương ứng.

| Tính năng | Dữ liệu và thao tác | Nguồn |
| --- | --- | --- |
| Đăng nhập | Đăng nhập, làm mới và thu hồi phiên, mở phiên khách, quên mật khẩu | `src/lib/auth/service.ts`, `src/features/auth/hooks/use-forgot-password.ts` |
| Tài khoản | Hồ sơ, mật khẩu, email, phiên đăng nhập, Google, xác thực hai yếu tố và xóa tài khoản. Thao tác nhạy cảm yêu cầu xác minh lại. | `src/features/profile/api.ts`, `src/screens/settings/account-screen.tsx` |
| Nhà | Nhà đang chọn, thành viên, mã mời, tỉnh thành và nhà demo | `src/features/household/api.ts` |
| Quyền riêng tư | Đồng ý dùng AI, nhật ký gửi dữ liệu, thời hạn lưu, xóa lịch sử và xuất JSON | `src/features/privacy/api.ts` |
| Đang dùng | Tổng quan hôm nay, mức tiêu thụ thường lệ, số liệu hôm qua và hoạt động thiết bị | `src/features/energy/api.ts` |
| Thời tiết | Điều kiện hiện tại và dự báo trên màn Đang dùng | `src/features/weather/api.ts` |
| Thống kê | Công suất, điện theo ngày, điện chờ, phòng và so sánh với các hộ khác | `src/features/energy/api.ts` |
| Tiền | Hóa đơn hiện tại, dự báo, lịch sử hóa đơn và dự báo theo thiết bị | `src/features/billing/api.ts` |
| Thiết bị | Danh sách, điện tiêu thụ và lượt chạy chi tiết | `src/features/devices/api.ts` |
| Cảnh báo | Hộp thư cảnh báo, đánh dấu đã xem, phản hồi và theo dõi | `src/features/alerts/api.ts` |
| Kế hoạch tiết kiệm | Kế hoạch hiện tại, cơ sở tính, tạo, dừng và xem lịch sử | `src/features/plan/api.ts` |
| Wappi | Hội thoại văn bản qua luồng SSE, ghi âm, đọc câu trả lời, hội thoại rảnh tay; đề xuất và xác nhận, hủy hoặc hoàn tác thẻ hành động trong app (watch, kế hoạch tiết kiệm, phản hồi cảnh báo, tùy chọn thông báo, lệnh giao diện), xác nhận bằng giọng nói, widget tiến độ kế hoạch, thẻ đề xuất chủ động và luồng SSE `action_result` | `src/features/copilot/api.ts`, `src/features/copilot/voice/live-speech.ts` |
| Thông báo | Nhận cảnh báo bất thường, chuyển bậc giá, tổng kết tuần, nhắc giữa kỳ kế hoạch tiết kiệm và đề xuất chủ động từ Wappi qua FCM. Danh sách trong ứng dụng lưu trạng thái đã đọc và mở thẳng hội thoại Wappi khi có đề xuất. | `src/features/notifications/api.ts`, `src/lib/push-device.ts` |

Ứng dụng lấy đơn giá cho thiết bị và phòng bằng cách chia tiền điện trong kỳ cho số kWh của chính kỳ đó. Nguồn: `src/lib/domain/pricing.ts`.
Khi chưa đủ dữ liệu, các màn Tiền, Thống kê, Thiết bị và Kế hoạch hiển thị mẫu có nhãn qua `PreviewState`.

## Kiểm tra tự động

Chạy trong thư mục gốc repo `wattprint-expo`:

```sh
pnpm format:check
pnpm check
npx expo-doctor
```

`pnpm check` chạy 1.363 ca kiểm thử trong 160 bộ, gồm kiểm tra liên kết tài liệu.
