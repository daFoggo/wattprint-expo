# F3 · Cảnh báo và Thống kê

Đối chiếu Expo với Next.js dashboard và hợp đồng FastAPI trong `report-insight.md`.
Phạm vi gồm phần Alerts của DEV-02 và DEV-03 theo bàn giao của điều phối viên.

| Mã | Trạng thái | Thay đổi và kiểm chứng |
| --- | --- | --- |
| ALT-01 | Đã sửa | Mẫu tạo watch mặc định bỏ `ends_on` để FastAPI áp dụng hạn theo quy tắc lặp hoặc một lần. Các lựa chọn hết hạn rõ ràng vẫn dùng được. Test `watchEndDate` và POST không có `ends_on`. |
| ALT-02 | Đã sửa | Hộp thư và Theo dõi dùng các hàng API trả về. Hộp thư tách cache theo quyền, phần hiển thị theo ngày che giờ như trước, mẫu theo thời điểm vẫn yêu cầu quyền tương ứng. Test cache key, giờ và cảnh báo W ở quyền theo ngày. |
| ALT-03 | Đã sửa | Nhóm theo trạng thái đã giải quyết rồi theo ngày Việt Nam, khử trùng ID và hiện “Đã tự hết”. Test nhóm qua nửa đêm và trang chồng nhau. |
| ALT-04 | Đã sửa | Expo và web dùng trang đầu 5 hàng với `status=open` và lấy tổng từ API. Web giữ truy vấn trang hỗn hợp cho hộp thư và bất thường thiết bị. Jest ở `src/features/alerts/recent.test.ts`, Vitest ở web (server.alerts.test.ts). |
| ALT-05 | Đã sửa | Mẫu dùng `gt`, có lựa chọn 15/30/60/120/240 phút cho mẫu chạy lâu của hộp thư và số ngày hoạt động cho mẫu bật/tắt. Rule `lt` đã tạo vẫn đọc và hiện được. Test phép tính và payload trong `templates.test.ts`, `watch-input.test.ts`. |
| ALT-06 | Đã sửa | Bật lại thay thế các rule active cùng thiết bị và metric theo web. Mutation cùng nhà chạy tuần tự, tải lại cache cả khi lỗi. Backend dùng hai thao tác DELETE/POST, nên nếu POST thất bại sau DELETE thì rule cũ đã bị hủy. Test thứ tự gọi và cô lập metric trong `device-event.test.ts`, `alerts.test.tsx`. |
| ALT-07 | Đã sửa | Bấm hàng mở nội dung. Thao tác đánh dấu đã xem, mở thiết bị và mở watch của người dùng có nút riêng; `SectionList` `extraData` cập nhật khi watch/bill tải xong. Test mở thiết bị, quyền viewer và mở watch liên kết trong `alerts.test.tsx`. |
| ALT-08 | Đã sửa | Hiện ngưỡng/giá trị kWh kèm VND, tiến độ tới ngưỡng với rule `gt` phù hợp, và dùng giờ tạo khi có giá trị nhưng thiếu giờ kiểm. Test trình bày vi trong `presentation.test.ts`. |
| ALT-09 | Ngoài phạm vi | F4 nối invalidate `alertsKeys.watches(homeId)` khi Wappi xác nhận tạo/hủy watch. Điểm nối ở luồng mutation/stream của Wappi, ngoài file F3. |
| ALT-10 | Đã sửa | Dùng W trực tiếp từ overview khi lịch sử công suất dưới hai mẫu, cùng cách xử lý khi thiếu W. Đã đối chiếu `sources.ts`, `templates.ts` và `templates.test.ts`. |
| ALT-11 | Đã sửa | Web và Expo báo lỗi hợp đồng khi tổng thiếu, sai định dạng hoặc vượt giới hạn số nguyên an toàn. Kích cỡ trang hộp thư theo điều hướng tương ứng. Test `src/features/alerts/api.test.ts` và web Vitest (alert-page.test.ts, server.alerts.test.ts). |
| ALT-12 | Đã sửa | Copy cảnh báo giữ số thập phân theo locale và phản hồi phân biệt hai verdict như web. Test 812,4 W và 812.4 W, các kiểu cảnh báo và giờ ở `presentation.test.ts`. |
| ALT-MON21 | Đã sửa | `alertCopy` và web AlertList dùng bậc hóa đơn cùng kỳ để phân biệt dự báo và bậc đã đạt khi `days=0`. Khi thiếu hóa đơn hoặc thuộc kỳ cũ, dùng tiêu đề ngưỡng trung tính. Test bậc thực tế 2, 3, 4 và thiếu hóa đơn. Đã xác nhận F2 truyền `runningBill` ở màn Đang dùng. |
| STA-01, STA-04 | Ngoài phạm vi | F1 xử lý màn và logic theo phòng. F3 cập nhật hai test tích hợp trong `stats.test.tsx` theo hành vi F1, hiện tiền tháng lịch riêng với dự báo còn lại trong kỳ. |
| STA-02 | Đã sửa | Mặc định 7 ngày, mở thêm lựa chọn 4 tuần khi đủ 56 ngày trọn, vẽ cả kỳ so sánh. Test chuyển chế độ trong `stats.test.tsx`. |
| STA-03 | Đã sửa | Mở xu hướng sau 37 ngày trọn, dùng cửa sổ 30 ngày và trung bình trượt 7 ngày. Test biên 36/37 ngày và giá trị hai đầu đường trong `days.test.ts`. |
| STA-05 | Đã sửa | Chế độ Kỳ chờ hóa đơn, có lỗi và nút thử lại riêng. Chỉ dùng ngày 1 khi API trả `null`. Test lỗi hóa đơn khi dữ liệu ngày đã có. |
| STA-06 | Đã sửa | Dùng một mốc cho bốn dải công suất, mở dải đầu có số đo, chọn dải từ cùng snapshot và đánh dấu mốc cuối chưa đủ theo web. Giữ số trung bình, so sánh hôm nay và dải bất định hiện có của Expo cạnh P50. Test dải mặc định, chuyển dải offline và biên khoảng cuối. |
| STA-07 | Đã sửa | Thêm lối từ Thống kê sang màn dự báo hóa đơn hiện có `/money/forecast`. |
| STA-08 | Đã sửa | Gọi đúng ước tính là “mỗi 30 ngày”. Có test hiển thị. |
| STA-09 | Đã sửa | Dùng cùng điều kiện thiếu cohort hoặc kWh, ghi nguyên nhân ở lối vào và giữ điều hướng mobile đến màn giải thích. |
| DEV-01, DEV-04–07 | Ngoài phạm vi | Các mục ở phần thiết bị, phòng và tiền thiết bị do F1 phụ trách. |
| DEV-02 | Đã sửa phần Alerts | `AddWatchSheet` với `initialDevice` hỗ trợ thời lượng, đỉnh W và kWh/tiền theo ngày. Quyền theo ngày chỉ có kWh/tiền. Test ngưỡng từ ngày trọn, chuyển VND sang kWh và lưu watch quyền theo ngày. Cần nối quyền trong màn thiết bị. |
| DEV-03 | Đã sửa phần Alerts | `deviceAlertsQuery` lấy mọi bất thường cùng thiết bị ở trang đầu, gồm cảnh báo đã giải quyết. `DeviceAnomalyAlerts` có nội dung, verdict và nút đã xem. Test query và thao tác hiển thị. Cần nối vào màn thiết bị. |

## Bàn giao tích hợp

- DEV-02. Tại `src/screens/devices/detail.tsx`, cho owner/member với thiết bị đã nhận diện mở
  `AddWatchSheet` khi chỉ có quyền theo ngày. Tách điều kiện mở mẫu ngày khỏi điều kiện có thao tác bật/tắt.
- DEV-03. Tại cùng file, đổi từ `deviceAlertQuery` sang `deviceAlertsQuery` và thay khối banner/feedback đơn
  bằng `DeviceAnomalyAlerts` với `alerts={anomaly.data ?? []}`, `homeId`, `daily`, `canWrite`.
  Giữ retry và pull-to-refresh. Query cũ vẫn có thể cấp một hàng chưa giải quyết cho màn đang dùng.
- STA-06. Các số liệu phụ của Expo được giữ vì có nhãn riêng và cùng mốc đọc với biểu đồ. Điều phối viên có thể
  ghi ruling về khác biệt trình bày này khi review.

## Kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| Prettier trên toàn bộ file F3 (Expo) | Qua (0 lỗi). |
| ESLint (`--max-warnings 0`) trên `src/features/alerts`, `src/features/stats`, `src/screens/alerts`, `src/screens/stats` | Qua (0 lỗi, 0 cảnh báo). |
| `pnpm exec tsc --noEmit` (Expo) | 0 lỗi trong phạm vi F3; 5 lỗi còn lại nằm ngoài phạm vi ở F4 (`src/features/copilot/*`, `src/screens/wappi/*`). |
| Jest vùng F3 + i18n + guards (`boundaries`, `design-guard`, `uniwind-guard`, `contrast`) | 23/23 suite, 297/297 test qua (gồm 16 suite / 153 test vùng F3). |
| `scripts/docs-links.test.ts` cho `fix-F3.md` | Qua (1/1). |
| `pnpm format:check` toàn repo Expo | Mã thoát 1 do 11 file ngoài phạm vi F3 đang sửa song song (`src/features/copilot/*`, `src/screens/settings/{email-sheet,notifications}.tsx`, `src/screens/wappi/chat-thread.tsx`). |
| Web (`wattprint-nextjs/apps/dashboard`, 12 file insight) | Vitest 3/3 suite (12/12 test) qua; ESLint (`--max-warnings 0`) qua; Prettier qua; `tsc --noEmit` qua. |
| Thiết bị | Chưa kiểm trên thiết bị. Kiểm emulator và log JS nằm trong bước cuối của điều phối viên. |
