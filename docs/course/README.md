# Ứng dụng di động WattPrint (Expo)

`wattprint-expo` là ứng dụng Android của hệ thống WattPrint, viết bằng Expo và React Native. Tài liệu này tóm tắt vai trò của ứng dụng trong hệ thống, ngăn xếp kỹ thuật, cách chạy trên thiết bị thật và ranh giới giữa dữ liệu API thật với dữ liệu mock.

## Vị trí trong hệ thống

Ứng dụng là một client độc lập gọi vào cổng Envoy của backend WattPrint qua biến `EXPO_PUBLIC_API_URL` (`src/env.ts:10`, `src/lib/session.ts:85-86`).

- Xác thực: đăng nhập OIDC Authorization Code kèm PKCE với Keycloak (`src/lib/auth-service.ts:109-198`). Refresh token lưu trong `expo-secure-store`, access token giữ trong bộ nhớ và tự làm mới khi nhận 401 (`src/lib/http.ts:145-153`). Chế độ xem nhà demo không cần tài khoản gọi `POST /demo/homes/{key}/guest/mobile` (`src/lib/auth-service.ts:201-208`).
- Điều hướng và màn hình: Expo Router trong `src/app` bảo vệ nhóm màn hình đã đăng nhập bằng `Stack.Protected` (`src/app/_layout.tsx:49-55`) và chặn người dùng chưa có nhà bằng màn `NoHome` (`src/app/(app)/_layout.tsx:12-21`). Thanh điều hướng có năm tab là Đang dùng, Tiền, Wappi, Thống kê và Thiết bị (`README.md:10`). Hiện tab Đang dùng (`src/screens/now/index.tsx`), tab Wappi (`src/screens/wappi/index.tsx`) và các màn cài đặt (`src/screens/settings`) đã hoạt động. Ba tab Tiền, Thống kê và Thiết bị hiển thị màn giữ chỗ.

## Công nghệ sử dụng

Phiên bản lấy từ `package.json:5-68` và `README.md:121-141`.

| Thành phần | Phiên bản | Vai trò |
| --- | --- | --- |
| Expo và React Native | `58.1.1` và `0.88.1` | Ứng dụng Android dùng New Architecture, chạy bản dev build (không dùng Expo Go) |
| React và TypeScript | `19.3.0` và `6.0.3` | Giao diện bật React Compiler và kiểm tra kiểu tĩnh |
| Expo Router | `58.0.34` | Định tuyến theo thư mục trong `src/app` |
| Uniwind, Tailwind CSS và gluestack-ui v5 | `1.13.0`, `4.3.3`, `5.0.16` | Style bằng token ngữ nghĩa trong `src/global.css` và component sao chép tay ở `src/components/ui` |
| TanStack Query và Zod | `5.104.5` và `4.6.7` | Cache dữ liệu máy chủ và kiểm tra hợp đồng JSON trong `src/lib/http.ts:163-167` |
| Zustand, MMKV và SecureStore | `5.0.16`, `4.3.2`, `58.0.3` | Lưu cấu hình cục bộ bằng MMKV, lưu refresh token bằng `expo-secure-store` |
| i18next và Jest | `26.5.6` và `30.5.2` | Hai ngôn ngữ Việt và Anh cùng khóa ở `src/i18n`, kiểm thử tự động với RNTL `14.1.0` |

## Cách chạy trên thiết bị thật Pixel 8a

Quy trình đầy đủ nằm ở mục Device verification trong `AGENTS.md:90-107` và `README.md:28-54`. Không dùng Expo Go.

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

Khi bỏ trống `.env`, ứng dụng gọi API và Keycloak công khai cấu hình sẵn ở `src/env.ts:8-14`.

Mở lại ứng dụng bằng deep link và kiểm tra log không có dòng lỗi `E`:

```powershell
adb -s 3C081JEKB17021 shell "am start -p com.dafoggo.wattprint.dev -a android.intent.action.VIEW -d 'wattprint-dev://?__expo_url=http%3A%2F%2Flocalhost%3A11094&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'"
adb -s 3C081JEKB17021 logcat -d ReactNativeJS:V *:S
```

Dừng Metro sau khi kiểm xong. Nếu dùng emulator `Medium_Phone_API_37.0` (`emulator-5554`), thay `localhost:11094` bằng `10.0.2.2:11094` và build riêng bản x86 vì gói x86 không cài được trên Pixel 8a (ARM).

### Tài khoản demo

Tài khoản demo do stack backend trong repo wattprint-fastapi khởi tạo khi chạy `docker compose up -d --wait`. Mật khẩu mặc định của bản demo là `Demo-Wattprint-2026!`.

| Vai trò | Tài khoản hoặc cách vào | Phạm vi trên ứng dụng |
| --- | --- | --- |
| Chủ nhà (`owner`) | `refit.house2@wattprint.local` | Xem đủ số liệu, sửa thông tin nhà, quản lý thành viên, tạo mã mời, xóa lịch sử |
| Thành viên đủ giờ (`member`, `full`) | `refit.house2.member@wattprint.local` | Xem đủ số liệu và danh sách thiết bị, không sửa nhà hay quản lý thành viên |
| Thành viên theo ngày (`member`, `daily`) | `refit.house2.daily@wattprint.local` | Màn Đang dùng ẩn danh sách thiết bị theo giờ (`src/screens/now/index.tsx:31-34`) |
| Khách xem (`viewer`, khách demo) | Chọn Xem nhà demo ở màn đăng nhập, không cần mật khẩu | Tạo phiên khách 24 giờ chỉ xem qua `POST /demo/homes/{key}/guest/mobile` (`src/lib/auth-service.ts:201-208`) |

## Dữ liệu API thật và dữ liệu mock

Trong 11 thư mục dưới `src/features`, các miền đã nối API thật gồm:

- `auth`: đăng nhập OIDC PKCE, khách demo, làm mới và thu hồi phiên (`src/lib/auth-service.ts:186-208`).
- `profile`: đọc và xóa tài khoản `/users/me` (`src/features/profile/api.ts:8-15`).
- `household`: nhà, thành viên, mã mời, tỉnh thành và danh sách nhà demo (`src/features/household/api.ts:30-107`).
- `privacy`: đồng ý AI, nhật ký gửi dữ liệu, lưu giữ, xóa lịch sử và xuất JSON (`src/features/privacy/api.ts:17-61`).
- `notifications`: đọc và sửa tùy chọn thông báo `/users/me/preferences` (`src/features/notifications/api.ts:9-24`).
- `billing`: hóa đơn hiện tại, dự báo và lịch sử hóa đơn (`src/features/billing/api.ts:17-40`, nối ở commit `905756e`).
- `devices` (danh sách): đọc `GET /energy/devices` (`src/features/devices/api.ts:7-13`, nối ở commit `8c2a6de`).

Các miền còn dùng dữ liệu giả qua `mockResponse` (`src/lib/mock.ts`) gồm:

- `devices` (chi tiết): `deviceQuery` giữ mock vì chưa có màn chi tiết (`src/features/devices/queries.ts:20-30`).
- `energy`: tab Thống kê chưa có màn hình và backend chưa có endpoint riêng cho `standby` (`src/features/energy/queries.ts:14-30`).
- `alerts`: chưa có màn hộp thư cảnh báo (`src/features/alerts/queries.ts:10-16`).
- `plan`: màn Đang dùng đọc gợi ý tiết kiệm và mục tiêu tiền, khác cấu trúc `actions` và `days` hiện có ở backend (`src/features/plan/queries.ts:15-40`).
- `copilot`: chat thật dùng luồng SSE, cần bộ đọc stream riêng nên chưa nối (`src/features/copilot/queries.ts:13-20`).

## Kiểm tra tự động

Chạy trong thư mục gốc repo `wattprint-expo`:

```sh
pnpm format:check
pnpm check
npx expo-doctor
```

Lần chạy kiểm tra tài liệu ngày 2026-12-09: `pnpm format:check` thoát mã 0 và `pnpm exec jest --ci scripts/docs-links.test.ts` đạt 95 test qua.
