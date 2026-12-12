# F2 · Đang dùng, Nhà và Thời tiết

12/12/2026. Expo gốc `6515f36`, web tham chiếu `e1797f9`, FastAPI `a8c2200`.
Xem [brief](brief-fix.md), [spec](spec.md), [plan](plan.md) và [audit vùng](report-energy.md).

Trong 19 mục ENR được giao, 15 mục đã sửa, ENR-07 sửa phần trong phạm vi, 3 mục chuyển F3.
Hai bàn giao bổ sung MON-03 và MON-21 đã sửa. ENR-16 và ENR-18 thuộc F1.

| Mục | Trạng thái | Thay đổi và bằng chứng |
| --- | --- | --- |
| ENR-01 | Đã sửa | Cơ cấu dùng nhãn Hôm nay cho `today_kwh` ở cả hai quyền. FastAPI `routes/devices.py` chỉ ẩn `on` và `watts` của daily. `src/screens/now/device-mix.tsx`, `src/screens/now/now.test.tsx`. |
| ENR-02 | Đã sửa | Daily dùng cặp `todayKwh/todayAmount` từ hóa đơn máy chủ như web, kể cả ngày đầu kỳ hoặc đổi biểu giá. Khi thiếu hóa đơn, dùng tổng hôm nay của overview mà backend cấp đến mốc 6 giờ gần nhất cho daily. Bỏ ước tính tiền hôm qua từ biểu giá hiện tại. `src/screens/now/index.tsx` và test Now. |
| ENR-03 | Ngoài phạm vi | Màn thêm watch và dữ liệu lịch sử thuộc F3. Nhánh F3 đang dùng `overview.data?.watts` trong `src/screens/alerts/add-watch-sheet.tsx`. |
| ENR-04 | Ngoài phạm vi | Trục timestamp của biểu đồ thuộc F3. Màn `src/screens/stats/index.tsx` và biểu đồ dùng chung là các điểm sửa. |
| ENR-05 | Đã sửa | Nhập đúng số nguyên 1–30, để trống gửi `null`. Dùng schema từ hồ sơ nhà để kiểm tra input và payload. `src/screens/settings/home-edit-sheet.tsx` và test lưu số chính xác. |
| ENR-06 | Đã sửa | Chủ nhà phải xác nhận trước khi hạ từ theo giờ xuống theo ngày. Hộp thoại nêu rõ xóa trò chuyện, cảnh báo theo từng lúc và cảnh báo tùy chỉnh tại nhà đó. `src/screens/settings/home.tsx` và test PATCH sau xác nhận. |
| ENR-07 | Phần F2 đã sửa, còn một phần ngoài phạm vi | Mặc định 7 ngày, xếp cả Other, giữ top 5 và gộp khi có từ hai mục còn lại. Test Now và `src/screens/now/device-mix-data.test.ts` kiểm tra Other, mục thứ sáu và kWh nhỏ. Làm tròn từng ngày trước khi cộng như web cần sửa `src/features/devices/schemas.ts` của F1 vì `toDevice` hiện đã gộp `week_kwh` trước khi F2 nhận dữ liệu. |
| ENR-08 | Đã sửa | Hiện tỷ lệ chưa gán, độ tin cậy chung theo mốc 20% và 40% và độ tin cậy từng mục từ `estimate.level`. `src/screens/now/device-mix-data.ts` và test tại cả hai ngưỡng. |
| ENR-09 | Đã sửa | Gọi model từ 00:00 Việt Nam đến thời điểm đọc, tổng hợp các giờ có số đo. Lệch dưới 5% hiện “Như thường lệ”, phần lệch còn lại có ước tính VND theo giá kỳ khi có. Lỗi model được xử lý như lỗi của dữ liệu phụ. Test cửa sổ, 4xx/503 và trạng thái như thường lệ. `src/features/energy/api.ts`, `src/screens/now/index.tsx`. |
| ENR-10 | Đã sửa | Dùng đủ 24 giờ API trả về, hiện khi có mẫu công tơ mới nhất, nhãn “24 giờ qua”. Thứ tự mới nhất trước giữ theo đề xuất trong audit cho danh sách mobile. Test phiên trước nửa đêm và mở đủ danh sách. `src/features/energy/api.ts`, `src/screens/now/activity-list.tsx`. |
| ENR-11 | Ngoài phạm vi | Cửa sổ mặc định cần chọn ở màn Thống kê và query F3. Nhánh F3 có `powerRangesQuery`; F2 không chỉnh. |
| ENR-12 | Đã sửa | Dùng đủ mốc 24 giờ để chọn giờ dễ mưa nhất. Hiện cảm nhận, biên nhiệt, độ ẩm, gió, nguồn, địa điểm và giờ quan trắc. Đồng hồ Việt Nam 24 giờ ở cả hai ngôn ngữ. Test có giờ mưa lớn nhất sau mốc 12 giờ. `src/features/weather/schemas.ts`, `src/screens/now/weather-pill.tsx`. |
| ENR-13 | Đã sửa | Phân biệt thiếu tỉnh, thiếu nhà, lỗi API. Chủ nhà thấy nút mở Cài đặt Nhà khi thiếu tỉnh. Key chứa nhà, ngôn ngữ và tỉnh, đồng thời invalidate weather của nhà sau khi lưu tỉnh. Test phân loại lỗi, CTA và invalidate. |
| ENR-14 | Đã sửa | Viewer tài khoản thường dùng cùng form và mutation nhập mã với NoHome. Khách vẫn xem demo theo quyền và lỗi riêng cũ. Test viewer gửi mã đã trim, khách không thấy form. `src/screens/no-home/invite-form.tsx`, `src/screens/settings/home.tsx`. |
| ENR-15 | Đã sửa | Chủ nhà có thể ghi hoặc xóa diện tích. Kiểm giới hạn 1–10.000 m² và tối đa hai số lẻ theo backend, hỗ trợ dấu phẩy, ánh xạ `unknown_province` riêng. Test lưu hồ sơ và xóa diện tích. |
| ENR-17 | Đã sửa | Key overview và mức thường lệ gắn ngày Việt Nam, overview cũng gắn quyền. Dùng lại `useVietnamDay` của F1, làm mới bill và thiết bị lúc đổi ngày, kiểm tra lại Nhà khi focus Đang dùng. Nếu GET Nhà xác nhận hourly → daily cho cùng nhà thì xóa trạng thái query cũ theo luồng đổi nhà. Test cache và test timer F1. |
| ENR-19 | Đã sửa | Hiện hạn thực tế từ `expires_at` theo giờ Việt Nam, ghi một người dùng một lần. Test ngày hết hạn và chia sẻ mã. `src/screens/settings/home.tsx`. |
| ENR-20 | Đã sửa | Hàng thành viên hiện email nếu có và khác tên, giữ dấu “Bạn”. Test tìm theo email và thấy email trong kết quả. `src/screens/settings/home.tsx`. |
| ENR-21 | Đã sửa | Pill giữ một số lẻ gần 0°C, ghi đơn vị °C và loại dấu âm khi đã làm tròn về 0. Test ERA5 0,2°C và mốc -0,04°C. Xem tái hiện bên dưới. |
| MON-03 | Đã sửa | `src/screens/now/plan-card.tsx` dùng `planProgress` và `planTariff` giống màn Kế hoạch. Test hóa đơn bậc thang và VAT cho 18.360 ₫ trên mục tiêu 70.200 ₫ và thanh 26%; phương án thiếu biểu giá hiện kWh. |
| MON-21 | Đã sửa | Đang dùng truyền hóa đơn kỳ đang chạy vào `alertCopy`. Test cảnh báo dự kiến bậc 3 khi hóa đơn là bậc 2. Emulator REFIT House 2 đã hiện “Dự kiến sang bậc 3 hôm nay” bên Đang dùng và “Đang ở bậc 2” bên Tiền điện. |

## ENR-21 · Dữ liệu gốc và tái hiện

- Trên `emulator-5554` trước sửa, nhà REFIT House 2 hiện “0° · mây rải rác”. Log tạm ngay sau schema API
  ghi `source: era5`, `now.temp: 0.20000000298023224` và `now.feels_like: -3.5` lúc 16:00 giờ Việt Nam.
  Đã bỏ log chẩn đoán. Có thể tái hiện bằng fixture API với giá trị 0,2.
- FastAPI chọn ERA5 đã lưu khi demo không có tỉnh. `stored_weather` ở `services/core/app/modules/energy/services/weather.py`
  lấy nhiệt độ từ dữ liệu của nơi ghi tại Loughborough, Anh. Expo truyền số đó qua schema rồi formatter pill làm tròn
  0 chữ số. Web dùng cùng trường và `Math.round(now.temp)`, đồng thời ghi °C và nguồn trong popover.
  Giữ một số lẻ gần điểm đóng băng xử lý trường hợp 0,2°C bị đọc thành 0°C mà vẫn hiển thị được số 0 thực.
- Sau sửa, đọc lại trên emulator lúc dữ liệu chuyển sang 17:00. Pill hiển thị “0,1°C” và chi tiết hiện
  “Nơi đo dữ liệu nhà demo (Loughborough, Anh) · ERA5”, biên nhiệt và tám mốc. Ảnh chụp và cây UI đã được kiểm.
  Không có dòng ReactNativeJS mức E sau lần nạp lại. Pixel 8a không xuất hiện trong `adb devices`.

## Checklist

- Worker thay thế lần 2 kiểm lại: test vùng F2 chạy 14 suite, 92 test, tất cả đạt. ESLint (zero warning) và Prettier các tệp F2 đạt.
  `tsc --noEmit` không còn lỗi ở `features/{energy,household,weather}`, `screens/{now,no-home,settings/home*}`; còn lỗi ở vùng khác
  (`src/features/copilot/components/widget-view.test.tsx`, `screens/wappi/chat-thread.tsx`, `screens/wappi/workspace.tsx`) thuộc F4.
- Sửa test lỗi dây chuyền: test «suggests setting a province» tạo hai lần render trong cùng một test (unmount rồi mount lại), làm 19 test
  sau nó trong `now.test.tsx` thất bại khi chạy cả file (từng test chạy riêng thì đạt). Tách thành hai test, và test viewer dùng
  `viewerHome` (`dailyHome` có role owner nên vẫn thấy lối vào Cài đặt).
- Kiểm liên kết riêng báo cáo F2 đạt. Suite docs toàn repo vẫn báo đường dẫn ở các brief và audit khác.
- `pnpm dlx expo-doctor` đạt 19/20. Kiểm tra phiên bản SDK báo lệch `expo`, `expo-dev-client`,
  `expo-file-system` và `expo-router`. Phần này nằm ngoài thay đổi F2.
- Commit F1 `7faa8f0` đã chứa 5 tệp F2 đang làm: query năng lượng, query Nhà, màn Đang dùng, test Đang dùng và pill.
  Review F2 dựa trên diff từ `6515f36` cùng untracked files; worker không sửa lịch sử.

## Anti-patterns

- Suy ngày của bucket từ thời điểm query trả xong.
- Dùng giá điện hiện tại để tính lại tiền ngày khác khi máy chủ đã tính tiền đúng ngày.
- Làm tròn dữ liệu gần điểm đóng băng mà bỏ luôn thông tin nguồn và địa điểm quan trắc.

## Sources

- [Audit năng lượng](report-energy.md), [brief F1–F5](brief-fix.md), [plan lane L](plan.md).
- Web dashboard, thư mục features: energy/components/device-mix.tsx, energy/queries.ts,
  billing/components/bill-summary.tsx, weather/components/weather-card.tsx, weather/queries.ts,
  home/schemas.ts và privacy/components/members.tsx.
- FastAPI: route dashboard, devices, billing/current, weather; hàm `stored_weather` và `daily_now`.
