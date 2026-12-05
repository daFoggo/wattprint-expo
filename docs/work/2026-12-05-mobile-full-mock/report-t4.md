# Task 4 · Đang dùng

Ngày 2026-12-05. Expo SDK 58, React Native 0.88. Lane L theo [plan](plan.md) và [spec](spec.md) đã duyệt.

## Bàn giao

- Màn Đang dùng dùng hàng chuông và hồ sơ của `HeaderActions`, dự báo tiền cuối kỳ và thang sáu bậc. Mock hiện
  cho 1,33tr đ và sang bậc 6 ngày 11/12. Thiết bị đang bật cộng 1.300 W, gồm điều hòa phòng ngủ 1.120 W
  và hai thiết bị khác 180 W. Các số lấy từ query dùng chung.
- Thẻ Nên làm lấy gợi ý có `savingHigh` lớn nhất. Nút Lập kế hoạch chuyển ID gợi ý sang /plan qua tham số pick.
  Chevron ở thẻ Đang bật mở /devices. Quyền daily hiện “Theo ngày” và ẩn thẻ Đang bật.
- Dùng trạng thái tải, rỗng, lỗi có thử lại, ngoại tuyến và giao cho `NoHome` khi query nhà trả null.
  Test màn dùng query và kịch bản mock thật. Hai khối do task khác sở hữu, HeaderActions và NoHome, được thay
  bằng test double để cô lập kiểm tra.
- Bản vi của toàn bộ nội dung kịch bản thường có 47 mục khi tách theo khoảng trắng, đếm cả sáu nhãn bậc,
  bỏ ký hiệu ≈ đứng riêng, chữ tắt hồ sơ và thanh hệ thống/tab. Dấu trừ trước khoản tiết kiệm giữ nguyên
  ý giảm tiền và dành chỗ cho nhãn “Lập kế hoạch”. Đây là số đếm từ chuỗi, chưa đo trên ảnh đầu màn.

## Kết quả lệnh

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest --runInBand src/screens/now` trước triển khai | 1 suite, 9 test đỏ vì màn chỉ có nội dung giữ chỗ. |
| `pnpm exec jest --runInBand src/screens/now src/i18n/areas.test.ts scripts/design-guard.test.ts scripts/uniwind-guard.test.ts scripts/boundaries.test.ts` | 5 suite, 71 test đạt, gồm 9 test Đang dùng. |
| `pnpm exec eslint --max-warnings 0` với bốn tệp TSX của Task 4 | Mã thoát 0, 0 cảnh báo. |
| `pnpm exec prettier --check` với bốn tệp TSX và hai locale Task 4 | Mã thoát 0. |
| `pnpm exec tsc --noEmit` | Mã thoát 1. Không có lỗi trong tệp Task 4. Các tệp có lỗi của lần chạy cuối được liệt kê bên dưới. |
| `npx expo-doctor` | 20/20 kiểm tra đạt. |
| `pnpm exec jest --runInBand scripts/docs-links.test.ts -t report-t4.md` | Báo cáo này qua kiểm tra liên kết và đường dẫn. |

Typecheck báo lỗi trong `src/features/copilot/replies.ts`, `src/features/household/components/demo-home-picker.tsx`,
`src/screens/plan/plan-builder.tsx`, `src/screens/plan/plan.test.tsx`, `src/screens/stats/stats.test.tsx`
và `src/screens/wappi/wappi.test.tsx` trên cây làm việc chung khi các task song song đang triển khai.

## Còn kiểm tra

- Đã đối chiếu hai ảnh duyệt Now và hướng thiết kế. Skill Mobbin được hook đề xuất nhưng không có trong môi trường.
- Coordinator kiểm tra deep link, sáng/tối, ảnh, chữ thực tế ở 390×844, log ReactNativeJS và tích hợp NoHome trên
  thiết bị. Worker giữ emulator và ADB nguyên trạng, không review hay commit.
- Coordinator chạy kiểm tra toàn repo ở cuối đợt theo mục Kiểm chung của plan.
