# F1. Hóa đơn, kế hoạch và chi phí thiết bị

Expo bắt đầu tại `6515f36`. Mã tham chiếu web đối chiếu theo [report-money.md](report-money.md),
[report-insight.md](report-insight.md) và [report-energy.md](report-energy.md). Lane L, mã đang ở worktree chung.
Điều phối viên phụ trách review độc lập và kiểm giao diện trên thiết bị.

| Mã | Trạng thái | Thay đổi và kiểm tra |
| --- | --- | --- |
| MON-01 | Đã sửa | `src/screens/stats/rooms.tsx` hiển thị tiền tháng lịch và tiền dự báo phần còn lại của kỳ riêng. `rooms.test.tsx` kiểm hai khoản với kỳ 15/11–14/12. |
| MON-02 | Đã sửa | `forecast-summary.tsx` dùng `forecast.tier` trong tiêu đề và giữ `next` cho cảnh báo có ngày. `forecast.test.tsx` kiểm bậc khác nhau và trường hợp `next = null`. |
| MON-03 | Đã sửa | `src/features/plan/presentation.ts` định giá tại kWh dự báo đã lưu bằng bậc và VAT. Tab Tiền, kế hoạch đang chạy và chi tiết lịch sử dùng chung kết quả. Khi thiếu giá, tiến độ và lượng tiết kiệm dùng kWh. Test 55 kWh qua mốc 50 kWh xác nhận 36%. |
| MON-04 | Đã sửa | `tier-ladder.tsx` đặt hai mốc theo bậc từ API. Bậc mở kéo tới 110% số kWh lớn nhất. Màu dùng 5 token Expo theo số bậc, lặp ở bậc 6 như cơ chế web. Test mốc 400 kWh và hai mốc 600/900 kWh. |
| MON-05 | Đã sửa | `forecast.ts` bỏ đường ngưỡng vượt bậc khỏi đường nội suy minh họa. Thẻ chi tiết hiển thị ngày chuyển bậc từ `next.on` với xác suất API. Test biểu đồ giữ số đo thực và bỏ ngưỡng gây giao điểm giả. |
| MON-06 | Đã sửa | `forecast-summary.tsx`, `device-forecast-sheet.tsx`, `device-forecast-card.tsx` và `src/screens/devices/detail.tsx` hiện đủ VND đến đồng. Test dự báo và chi tiết thiết bị kiểm định dạng. |
| MON-07 | Đã sửa | `devices.en.json` và `devices.vi.json` gọi đúng tháng lịch ở tóm tắt và chi tiết. Dữ liệu lấy từ `month_kwh`. |
| MON-08 | Đã sửa | `src/screens/money/index.tsx` hiện khoảng ngày, kWh, tiền hôm nay, mức dùng và tiền mỗi bậc, trước VAT, VAT và tổng theo API. Kỳ đổi giá có chú thích cho bậc hiện hành. |
| MON-09 | Đã sửa | `planStartOptions` tạo đủ ngày từ `earliest_start` đến ngày hôm nay tại Việt Nam hoặc ngày cuối kỳ. Test xác nhận đủ 26 ngày và khoảng rỗng khi chưa đến ngày cho phép. |
| MON-10 | Đã sửa | `src/screens/plan/new.tsx` dùng NumberStepper bước 5 W với giới hạn từ `alwaysOnSteps`. Giữ các mức gợi ý. Test đơn vị cũ kiểm dải bước và mức gợi ý. |
| MON-11 | Đã sửa | `plan-progress.tsx` dùng `deviceVs` với dữ liệu đóng băng hoặc dữ liệu ngày thiết bị, và so W tải nền hiện tại với lúc bắt đầu. `planWeeklyOutcomes` tính kWh chênh lệch và dải nhiễu theo số ngày đo. Test công thức tuần và nguồn dữ liệu `deviceVs`. |
| MON-12 | Đã sửa | `history.tsx` và `plan-progress.tsx` hiện trọn kỳ hoặc số ngày trước khi dừng. Chi tiết có số ngày đã đo trên thời lượng. Test luồng kế hoạch kiểm bản ghi dừng sau 1 ngày. |
| MON-13 | Đã sửa web | Tác vụ stopPlanAction trên Dashboard chỉ coi 404 `plan_not_found` là đã dừng. `plan-progress.tsx` báo lỗi thao tác và giữ nội dung kế hoạch. Vitest kiểm 403, việc không refresh khi bị từ chối và 404 có đúng mã. |
| MON-14 | Đã sửa | `src/features/devices/pricing.ts` sắp theo kWh tháng vì cùng đơn giá. Chi tiết ước tính số tiền năm từ thời gian đã qua trong tháng theo giờ Việt Nam. Test xếp thiết bị Khác và tính theo ngày lẻ. |
| MON-15 | Đã sửa | `rooms.tsx` dựng chi phí từ hóa đơn và thiết bị. Lỗi dự báo có thông báo và nút thử lại riêng. Test dựng tiền tháng khi dự báo lỗi hoặc đã có dữ liệu. |
| MON-16 | Đã sửa | `device-forecast-sheet.tsx` đưa `deviceId.key` vào tham số `add` khi mở bộ tạo kế hoạch. Test sheet kiểm đường dẫn và đúng mã hành động. |
| MON-17 | Đã sửa | `use-billing-day.ts` cập nhật ngày khi sang 0 giờ Việt Nam và khi app trở lại foreground. Hóa đơn và dự báo làm mới khi kỳ hết hạn, cơ sở tạo kế hoạch cũng làm mới. Hai màn Tiền từ chối ghép dự báo khác kỳ. Mức bình quân dùng ngày snapshot của hóa đơn. Test ngày đổi khi màn còn gắn và kiểm dữ liệu khác kỳ. |
| MON-18 | Đã sửa | `new.tsx` hiện tiền từng gợi ý, bậc tránh được nếu API có, kWh trung tâm và hóa đơn trước/sau. Cặp hóa đơn dùng `billFor` cùng với phép tính tiết kiệm. |
| MON-19 | Đã sửa web | Bảng PastBills trên Dashboard bỏ tỷ lệ khi tiền kỳ trước bằng 0. Vitest kiểm không hiện Infinity hay NaN. Đề xuất giữ 12 kỳ ở màn lịch sử riêng của app và 6 kỳ ở bảng tóm tắt web. |
| MON-20 | Đã sửa | `src/screens/plan/index.tsx` tạo bảng nhãn theo `deviceId.key` từ gợi ý đã dịch. `plan-progress.tsx` dịch tải nền và dùng nhãn đã lưu khi gợi ý không còn. |
| MON-21 | Ngoài phạm vi | Thẻ bậc hiện tại của Tiền lấy `bill.tier`. Tiêu đề dự báo lấy `forecast.tier` sau MON-02. Cảnh báo trên Đang dùng lấy payload `tier_near`, xem mục dưới. |
| STA-01 | Đã sửa | Cùng nguyên nhân và kiểm thử với MON-01. |
| STA-04 | Đã sửa | Cùng nguyên nhân và kiểm thử với MON-15. |
| DEV-01 | Đã sửa | Cùng nguyên nhân với MON-07. |
| DEV-02 | Ngoài phạm vi | Danh mục watch, cách đặt ngưỡng và quyền theo ngày thuộc vùng Cảnh báo. |
| DEV-03 | Ngoài phạm vi | Truy vấn và thao tác xem bất thường theo thiết bị thuộc vùng Cảnh báo. |
| DEV-04 | Đã sửa thứ tự | Cùng test sắp mặc định với MON-14. Tìm theo tên và phòng vẫn phù hợp cách đọc danh sách Expo. Đề xuất ruling cho các điều khiển sắp theo cột và phân trang của bảng web. |
| DEV-05 | Đã sửa | `forecast-math.ts` lọc tháng cuối có số đo và nối các ngày dự báo đến sau số đo cuối. Chi tiết hiện cả chuỗi toàn 0. Test tháng liền kề, số 0 và dự báo trùng ngày. |
| DEV-06 | Đã sửa | Cùng công thức và test tiền năm với MON-14. |
| DEV-07 | Đã sửa | `power-runs.ts` dùng giờ kết thúc hoặc giờ bắt đầu nếu lần chạy còn diễn ra. Test lần bắt đầu sớm hơn nhưng kết thúc muộn hơn. App giữ lần gần nhất ở đầu danh sách. |
| ENR-16 | Đã sửa | Cùng nguyên nhân và kiểm thử với MON-15. |
| ENR-18 | Đã sửa | Cùng nguyên nhân và kiểm thử với MON-14. |

## Ngoài phạm vi

- **MON-21.** `src/screens/now/index.tsx` đọc nội dung cảnh báo gần nhất. Bộ dò tầng giá ở backend
  (wattprint-fastapi, services/core/app/modules/insight/services/detectors.py, dòng 172–183) đặt `days: 0`
  cho bậc hiện tại lẫn bậc dự báo vượt hôm nay. Copy cảnh báo lấy cùng giá trị đó để nói “đã sang bậc”.
  Đã chuyển bằng chứng cho điều phối viên. Payload thật của nhà mẫu cần đối chiếu khi chạy thiết bị.
- **DEV-02 và DEV-03.** `src/screens/alerts/add-watch-sheet.tsx` và `src/features/alerts/queries.ts`
  cần thay đổi hợp đồng template, quyền và kiểu dữ liệu cảnh báo trước khi chi tiết thiết bị nối vào.
- **STA-07 và STA-08.** Lối tắt dự báo trong Thống kê và ước tính điện tải nền theo 30 ngày nằm trong
  `src/screens/stats/index.tsx` và `src/screens/stats/standby.tsx`. Đây là vùng F3.
- **Tiến độ Đang dùng.** `src/screens/now/plan-card.tsx` gọi `planProgress` theo kWh.
  Cần truyền biểu giá nếu F2 áp dụng cách tính của MON-03 cho màn này.
- **Test Thống kê.** Hai test của màn phòng trong `src/screens/stats/stats.test.tsx` có kỳ vọng cũ
  về tổng tiền tháng cộng dự báo. Đã báo điều phối viên. Test F1 mới nằm ở `rooms.test.tsx`.

## Kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| Jest theo vùng F1 | 18 suite, 155/155 test qua. |
| Prettier và ESLint trên các file Expo của F1 | Qua. |
| `pnpm format:check` và `pnpm check` | Cả hai mã thoát 1 trên worktree chung lúc chạy. Prettier báo 22 file đang sửa ngoài F1. Lint gặp lỗi ở vùng đang làm song song và một chỗ xuống dòng trong `new.tsx` đã qua Prettier và lint riêng sau đó. |
| `pnpm exec tsc --noEmit` | Mã thoát 2. Bốn lỗi ở `src/features/alerts/presentation.test.ts`, `src/features/alerts/watch-input.test.ts` và `src/screens/stats/stats.test.tsx`. |
| Jest toàn Expo, 2 worker | 1.394 test qua, 18 lỗi thuộc năm suite. `presentation.test.ts` và `watch-input.test.ts` ở Cảnh báo, `now.test.tsx`, `stats.test.tsx` và `docs-links.test.ts`. Hai kỳ vọng cũ về tổng tiền phòng nằm trong suite Thống kê. |
| Kiểm liên kết báo cáo F1 | Qua. |
| Dashboard Vitest, 2 suite | 9/9 qua. ESLint theo file web qua. |
| Expo Doctor | 19/20 qua. Kiểm phiên bản báo lệch SDK của `expo`, `expo-router`, `expo-dev-client` và `expo-file-system`. |
| Thiết bị | Pixel 8a không có trong danh sách adb. Kiểm màn sáng và tối trên emulator thuộc lượt nghiệm thu của điều phối viên. |

Test đã tái hiện bậc dự báo, trần bậc mở, tiền đầy đủ, trộn hai kỳ, trạng thái phòng, giá trị tiến độ,
ngày bắt đầu, thứ tự thiết bị, hợp đồng dừng kế hoạch và mẫu số 0. Các bổ sung giao diện MON-08, MON-10,
MON-18 và MON-20 chưa có test giao diện riêng chạy đỏ trước thay đổi.

## Checklist

- Các mã trong phạm vi đều có trạng thái và bằng chứng ở bảng trên.
- Hai sửa đổi web đi kèm Vitest. Test hợp đồng quyền và xác nhận hiển thị trên thiết bị thuộc bước sau.
- Worktree để điều phối viên review và commit.

## Anti-patterns

- Không cộng số đã dùng trong tháng lịch với số dự báo cho phần còn lại của kỳ hóa đơn.
- Chỉ nối dự báo và hóa đơn có cùng ngày đầu và ngày cuối kỳ.

## Nguồn

- [Plan F1–F5](plan.md).
- [Yêu cầu sửa sai lệch logic](spec.md).

