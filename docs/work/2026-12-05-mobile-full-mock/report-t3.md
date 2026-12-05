# Task 3 · Khối giao diện

2026-12-05. Expo SDK 58, React Native 0.88, gluestack core 5.0.15 và Uniwind 1.13.
Phạm vi theo [plan.md](plan.md) và [spec.md](spec.md).

- Thêm `Headline`, `HeadlineEm`, `EyebrowCard`, `StackBar`, `Legend`, `SegmentedControl`, `BarChart` và `DeviceIcon`.
- Thêm `TierLadder` cho Đang dùng và Hoá đơn, với số bậc bằng RN Text và mốc theo vị trí kWh. Mốc vượt đầu trục
  dừng ở cuối bậc 6, có chiều rộng bằng bậc 5.
- Chép Actionsheet từ template Uniwind của gluestack. Dùng hiệu ứng xuất hiện của Reanimated có sẵn.
  Thêm `Progress size="lg"` dày 12 dp. Mặc định `md` dày 8 dp.
- Ghi thay đổi vendored trong README mục Decisions và cập nhật mục Component usage cùng tài liệu components và
  digest WattPrint. Hai tài liệu components đã bỏ tham chiếu đến các thành phần bị xoá.

## Kiểm tra

| Lệnh | Kết quả quan sát |
| --- | --- |
| `pnpm exec jest --runInBand --runTestsByPath <9 file test Task 3>` trước triển khai | Đỏ. Các module mới chưa có, Progress thiếu hai ca `lg`. |
| `pnpm exec jest --runInBand --runTestsByPath <9 file test Task 3> scripts/design-guard.test.ts scripts/uniwind-guard.test.ts` | 11 suite, 38 test qua. Bao gồm thao tác Actionsheet, kích thước Progress và hai vị trí mốc dự báo ở bậc 5 và 6. |
| `pnpm exec eslint --max-warnings 0 --no-warn-ignored <18 file TSX Task 3>` | Mã thoát 0, 0 cảnh báo. |
| `pnpm exec prettier --check <18 file TSX Task 3> README.md .claude/skills/wattprint-base/references/components.md` | Mã thoát 0. Các file trong thư mục docs được bỏ qua theo cấu hình Prettier của repo. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t components.md` | Hai tài liệu components qua. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t report-t3.md` | Báo cáo này qua. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts` | 102 qua, 3 lỗi ngoài phạm vi Task 3. Các file là báo cáo Vercel RN ngày 25/10, plan mobile-full-mock và báo cáo mobile-native-auth. |
| `pnpm exec tsc --noEmit` | Lần đầu còn lỗi tại các file test Task 2 đang viết. Lần cuối mã thoát 0. |
| `npx expo-doctor` | 20/20 kiểm tra qua. |
| `git diff --check` | Mã thoát 0. |
| `adb -s 3C081JEKB17021 get-state` | ADB báo không thấy Pixel 8a. |

## Còn kiểm tra

- Đợt C cần mở các màn dùng khối mới và kiểm tra theme sáng/tối, ảnh, log ReactNativeJS và số từ màn đầu.
  Cần kiểm thao tác kéo Actionsheet và cách các mốc thang bậc hiển thị khi gần nhau. Task 3 chỉ đối chiếu mockup và
  chạy kiểm tra tự động. Emulator dành cho worker auth trong đợt này.
- Coordinator chạy `pnpm format:check && pnpm check` ở cuối đợt theo plan. Task 3 chưa commit.
