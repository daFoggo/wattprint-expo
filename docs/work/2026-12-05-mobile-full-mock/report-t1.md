# Task 1 · Khung

Ngày 2026-12-05. Lane L, theo [plan](plan.md) và [spec](spec.md) đã duyệt.

## Bàn giao

- Stack đã đăng nhập chứa năm NativeTabs và 18 route ngoài tab. Hai route Thêm cảnh báo và Nhật ký gửi ra dùng
  `formSheet`. Stack dùng `unstable_settings.anchor` để giữ nhánh tab khi mở deep link theo API Expo Router 58.
- `/settings/dev` có bảy kịch bản mock, đặt lại query khi đổi kịch bản và giữ các kiểm tra SecureStore, modal, form.
  Bản phát hành chuyển route này về `/settings`. Các màn nghiệp vụ hiện là chỗ giữ theo plan.
- Đã giữ phần triển khai và test đúng của lượt trước, sửa bốn nhãn tab tiếng Việt bị hỏng dấu và cô lập
  Expo Router trong hai test Settings để Jest không nạp `standard-navigation` ESM.
- Đã cập nhật `AGENTS.md`, `README.md`, `docs/architecture.md` và `docs/design-system.md`. Spec giữ tên
  đường dẫn sang repo khác và phần dự kiến dưới dạng văn bản để bộ kiểm tra không coi chúng là file local.

## Kết quả lệnh

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/i18n/areas.test.ts` trước khi sửa locale | Đỏ đúng lỗi. Bốn nhãn tab có dấu hỏi thay dấu tiếng Việt. |
| `pnpm exec jest --runInBand src/lib/mock.test.ts src/i18n/areas.test.ts src/screens/settings/settings.test.tsx src/screens/settings-dev scripts/contrast.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts scripts/boundaries.test.ts` | 9 suite, 137 test đạt sau sửa. Các test mock tải, lỗi, đợi và truyền kịch bản đã có từ lượt trước. Chưa xác nhận được lần chạy đỏ ban đầu của các test đó. |
| `pnpm exec eslint --max-warnings 0` trên file TS, TSX và JS thuộc Task 1 | Exit 0. |
| `pnpm exec prettier --check` trên file code, locale, CSS và script render thuộc Task 1 | Exit 0. |
| `pnpm exec tsc --noEmit` | Exit 0. |
| `npx expo-doctor` | 20/20 check đạt. |
| `node scripts/contrast-report.js` | Các cặp đạt. Grid trên card 3,32 sáng và 7,13 tối. Neutral trên card 3,40 sáng và 3,55 tối. |
| `node docs/work/2026-12-05-mobile-full-mock/render-wappi.mjs` | Exit 0. Idle và happy 72×72, playful 288×288. |
| `node node_modules/jest/bin/jest.js --runInBand scripts/docs-links.test.ts` | 94 đạt, 8 lỗi. Spec và các doc thuộc Task 1 đều qua. |

Tám lỗi liên kết ngoài phạm vi ở client-state, components, ba backlog hoặc báo cáo lịch sử, plan đang triển khai
và hai bản tóm tắt wattprint-base. Chúng trỏ tới mã cũ đã xóa, đường dẫn repo bên cạnh,
tên module không có đuôi hoặc file dự kiến ở task sau. Đã để nguyên các file đó theo cột sở hữu.

## Emulator

Metro trả `packager-status:running` trên 11094. Đã tải bundle qua URL dev client với `10.0.2.2:11094`.
Đã mở deep link bằng `adb -s emulator-5554 shell am start -W -a android.intent.action.VIEW -d <url> com.dafoggo.wattprint.dev`.

- Đã thấy năm tab ở theme sáng, đúng thứ tự và có ảnh Wappi màu. Màu thân và mặt trong ảnh tab trùng PNG nguồn.
  Đã mở `/`, `/money`, `/wappi`, `/stats`, `/devices`, `/devices/x`, `/settings` và `/settings/dev`
  khi còn phiên. Ảnh sáng (đã bỏ khỏi repo, còn trong lịch sử git) ghi lại năm tab và chi tiết thiết bị trước khi sửa lỗi dấu tiếng Việt.
- Màn đầu bản vi có sáu từ theo chuỗi đã sửa, tính cả nhãn tab đang chọn. Nội dung chỗ giữ có bốn từ.
  Mốc Đang dùng trong spec là 47 từ.
- Khi mở `/bill`, lệnh lấy cây giao diện dừng với mã 137. Lần đọc kế tiếp thấy form đăng nhập.
  Đã dừng mở route theo plan. Không có thao tác đăng xuất hay đăng nhập lại trong lượt này.
- `adb -s emulator-5554 logcat -c` chạy trước lượt chụp. `adb -s emulator-5554 logcat -d ReactNativeJS:V *:S`
  không có dòng lỗi trong phần đã kiểm.
- Chưa kiểm 15 route còn lại, 404 ở `/energy`, theme tối, hai form sheet, đổi kịch bản trên thiết bị hoặc
  nhãn tiếng Việt sau sửa trên emulator. Jest đã kiểm thao tác đổi kịch bản và đặt lại query.
  Chưa kiểm điện thoại thật hoặc chạy bản phát hành.

Lệnh toàn repo `pnpm format:check && pnpm check` dành cho coordinator cuối đợt theo plan vì auth đang được
sửa song song. Metro dùng chung vẫn hoạt động. Lượt này chưa review hoặc tạo commit.
