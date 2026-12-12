# Audit logic Thống kê, Cảnh báo và Thiết bị

Đối chiếu mã nguồn web `e1797f9` và Expo `21a00b7` theo [brief chung](brief-common.md) và [brief Insight](brief-insight.md).
Các sai lệch ưu tiên nằm ở hạn của watch, dự báo tiền cuối kỳ theo phòng và nhãn kỳ của số liệu thiết bị.
Tổng cộng 3 MUST, 20 SHOULD và 5 MINOR.

Trong dẫn chứng, `W/` là `wattprint-nextjs/apps/dashboard/`, `R/` là gốc `wattprint-nextjs/`,
`A/` là gốc `wattprint-expo/` và `B/` là gốc `wattprint-fastapi/`, cùng dưới `D:/Dev_Projects/project-wattprint`.

## MUST

- **ALT-01 · Hạn mặc định của watch làm mất cảnh báo lặp.** Web bỏ `ends_on`. Backend mặc định 365 ngày
  cho watch lặp và chọn hạn theo metric cho watch một lần. Expo mặc định “kỳ này” và gửi `ends_on` cho mọi
  mẫu trừ bật/tắt thiết bị. Tạo watch ngày lặp vào hôm trước ngày bắt đầu kỳ mới thì rule ngừng ngay khi sang kỳ.
  Đề xuất mặc định theo backend và chỉ gửi `ends_on` nếu người dùng chọn hạn riêng.
  `W/features/insight/templates.ts:106-118`, `A/src/screens/alerts/add-watch-sheet.tsx:57-68`,
  `A/src/screens/alerts/add-watch-sheet.tsx:128-147`, `A/src/features/alerts/presentation.ts:135-140`,
  `B/services/core/app/modules/insight/services/watches.py:196-202`,
  `B/services/core/app/modules/insight/services/watches.py:253-270`.

- **STA-01 · Chi phí cuối kỳ theo phòng ghép hai khoảng thời gian.** Web lấy `month_kwh` để tính tiền đã dùng
  và trình bày riêng dự báo phần còn lại của kỳ. Expo cộng hai số rồi gắn nhãn “Cuối kỳ”. Với kỳ bắt đầu ngày 15,
  ngày 20 con số gồm cả tiền ước tính ngày 1–14 vốn thuộc kỳ trước. Web cũng ghi nhãn “kỳ này” cho phần đã dùng
  theo tháng. Đề xuất tách hai khoản như web và sửa nhãn ở cả hai bên. Chỉ hiện tổng cuối kỳ khi phần đã dùng
  lấy đúng từ ngày bắt đầu kỳ và hai khoản dùng cùng cơ sở tính giá.
  `W/features/energy/queries.ts:223-234`, `W/messages/vi/energy.json:121-127`,
  `W/features/billing/components/device-forecast.tsx:327-342`, `A/src/features/stats/rooms.ts:78-91`,
  `A/src/screens/stats/rooms.tsx:129-134`, `A/src/screens/stats/rooms.tsx:301-308`,
  `A/src/i18n/locales/areas/stats.vi.json:66-70`, `B/services/core/app/modules/energy/services/devices.py:109-140`,
  `B/services/core/app/modules/billing/services/device_forecast.py:247-257`,
  `B/services/core/app/modules/billing/services/device_forecast.py:283-289`.

- **DEV-01 · Nhãn “Kỳ này” trên Thiết bị chỉ nhầm thời gian tính tiền và kWh.** Web ghi “Tháng này”.
  Expo map `month_kwh` thành `periodKwh` rồi ghi “Kỳ này” ở danh sách và chi tiết. Ngày 2, với ngày chốt kỳ
  là 15, số liệu chỉ tính từ ngày 1 của tháng dù kỳ đã bắt đầu từ tháng trước. Đề xuất dùng tên dữ liệu và
  nhãn “Tháng này” ở cả hai ngôn ngữ, gồm cả biến thể khi danh sách hiện kWh.
  `W/features/energy/components/device-list.tsx:114-124`, `W/features/energy/components/device-stats.tsx:31-46`,
  `W/messages/vi/energy.json:48`, `W/messages/vi/energy.json:84-85`, `A/src/features/devices/schemas.ts:176`,
  `A/src/screens/devices/index.tsx:119`, `A/src/screens/devices/detail.tsx:291-302`,
  `A/src/i18n/locales/areas/devices.vi.json:5-6`, `A/src/i18n/locales/areas/devices.vi.json:37`.

## SHOULD

- **ALT-02 · Quyền theo ngày ẩn thêm cảnh báo và watch trên Expo.** Web hiện toàn bộ hàng FastAPI trả về và
  dùng ngày thay cho giờ. Expo loại `standby_high`, `unexplained_load`, `device_high_power` và cảnh báo có
  đơn vị W. Tab Theo dõi còn loại mọi watch đơn vị W. Khi thành viên được hạ quyền xuống theo ngày,
  họ có thể mất đường xem hoặc hủy một watch cũ vẫn thuộc mình. Đề xuất dùng cùng quy tắc hiển thị và kiểm thử
  trường hợp đổi quyền. Giữ quy tắc che giờ của API.
  `W/features/insight/components/alert-list.tsx:67-74`, `W/features/insight/components/alert-list.tsx:98-129`,
  `W/features/insight/components/watch-list.tsx:70-83`, `A/src/features/alerts/presentation.ts:26-33`,
  `A/src/screens/alerts/index.tsx:76-79`, `A/src/screens/alerts/index.tsx:153-158`,
  `B/services/core/app/modules/insight/routes/alerts.py:58-71`.

- **ALT-03 · Hộp thư trộn cảnh báo đã xử lý lên trước cảnh báo cần xem.** Web giữ thứ tự backend,
  chưa giải quyết trước rồi mới theo thời gian. Expo nhóm và sắp giảm dần theo ngày và giờ trên các trang
  đã tải. Cảnh báo đã giải quyết hôm nay có thể đứng trước cảnh báo đang mở hôm qua. Expo cũng thiếu
  nhãn “đã hết” trên hàng `resolved`. Đề xuất giữ ưu tiên trạng thái khi nhóm và hiện trạng thái đã giải quyết.
  `W/features/insight/components/alert-list.tsx:73-74`, `W/features/insight/components/alert-list.tsx:98-103`,
  `W/features/insight/components/alert-list.tsx:126-129`, `A/src/features/alerts/presentation.ts:117-130`,
  `A/src/screens/alerts/index.tsx:195-234`, `B/services/core/app/modules/insight/services/alerts.py:15-20`.

- **ALT-04 · Tổng quan có thể bỏ sót cảnh báo mở trên web và đọc dư dữ liệu trên Expo.** Web lấy trang
  đầu 5 dòng chung rồi giữ `open`. Nếu 5 dòng mới nhất đều đã xem nhưng một cảnh báo cũ hơn còn mở,
  web hiện rỗng. Expo truy vấn `status=open`, quét hết các trang và lọc theo quyền, dù màn chỉ dùng tiêu đề
  từ hàng đầu. Đề xuất thống nhất tập lọc và giới hạn lần đọc theo số dòng thực sự hiển thị. Nếu hiện tổng,
  lấy tổng phía backend khi bộ lọc phù hợp.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/page.tsx:88-108`, `W/features/insight/queries.ts:23-33`,
  `W/features/insight/alert-page.ts:1-2`, `W/features/insight/components/alert-list.tsx:73-78`,
  `A/src/features/alerts/queries.ts:56-68`, `A/src/screens/now/index.tsx:135-136`,
  `A/src/screens/now/index.tsx:191-202`.

- **ALT-05 · Tạo watch từ mẫu có thể lưu điều kiện khác web.** Web luôn gửi `gt`, giới hạn mẫu chạy lâu
  ở 15, 30, 60, 120 hoặc 240 phút và báo số ngày thiết bị có chạy với mẫu bật/tắt. Expo cho chọn `lt`
  với điện, tiền và công suất, tăng thời lượng từng 15 phút và bỏ thông tin số ngày đã chạy ở mẫu bật/tắt.
  Đề xuất dùng chung tập lựa chọn và nội dung xem trước. Nếu giữ `lt`, bổ sung cho cả web vì backend đã hỗ trợ.
  `W/features/insight/templates.ts:17`, `W/features/insight/templates.ts:90-118`,
  `W/features/insight/components/add-alert.tsx:223-224`, `W/features/insight/components/add-alert.tsx:277-286`,
  `W/features/insight/components/add-alert.tsx:318-331`, `A/src/features/alerts/templates.ts:79-116`,
  `A/src/screens/alerts/add-watch-sheet.tsx:216-262`.

- **ALT-06 · Bật lại một watch sự kiện giữ rule cũ trên Expo.** Web hủy mọi rule đang bật cùng thiết bị
  và metric, rồi tạo một rule mới nếu bật. Expo chỉ tạo nếu danh sách đang rỗng. Chọn lại mẫu bật thiết bị
  có thể hiện báo thành công dù hạn cũ vẫn giữ nguyên, hoặc giữ nhiều rule cũ nếu đã tồn tại.
  Đề xuất thống nhất “bật” là giữ nguyên hay thay thế và phản ánh đúng kết quả. Nếu cần đúng một rule,
  thao tác thay thế nên xử lý nguyên tử ở backend.
  `W/features/insight/actions.ts:94-135`, `A/src/features/alerts/api.ts:90-117`,
  `A/src/screens/alerts/add-watch-sheet.tsx:120-132`.

- **ALT-07 · Mở cảnh báo vừa đọc vừa ghi trạng thái, và khó đọc nội dung cảnh báo thiết bị thường.** Web
  hiện nội dung và tách thao tác đánh dấu đã xem khỏi liên kết thiết bị. Expo đánh dấu khi bấm hàng rồi đi
  thẳng sang thiết bị. Hàng có thiết bị và không phải model, như `device_long_run`, không đi vào nhánh
  mở nội dung. Expo cũng thiếu lối từ `watch_hit` hoặc `watch_broken` sang watch còn trong danh sách.
  Đề xuất cho đọc nội dung, mở thiết bị hoặc watch, và đánh dấu đã xem bằng hành động riêng.
  `W/features/insight/components/alert-list.tsx:98-145`, `A/src/screens/alerts/index.tsx:83-89`,
  `A/src/screens/alerts/index.tsx:195-235`.

- **ALT-08 · Danh sách watch mất ngữ cảnh của ngưỡng.** Web hiển thị giá tương đương VND kèm kWh khi có đơn giá,
  hiện mức tiến tới ngưỡng cho watch `gt` đang chạy và dùng giờ tạo khi có số đo nhưng thiếu giờ kiểm.
  Expo hiện kWh, chỉ có số đo cuối trong chi tiết và bỏ dòng giờ kiểm nếu giá trị đó là null.
  Đề xuất dùng chung hàm tạo dữ liệu hiển thị, gồm ngưỡng, số đo cuối và thời điểm tương ứng.
  `W/features/insight/components/watch-list.tsx:33-42`, `W/features/insight/components/watch-list.tsx:83-97`,
  `W/features/insight/components/watch-list.tsx:120-124`, `W/features/insight/components/watch-list.tsx:146-172`,
  `A/src/screens/alerts/index.tsx:41-52`, `A/src/screens/alerts/index.tsx:102-114`,
  `A/src/screens/alerts/watch-details-sheet.tsx:65-80`.

- **ALT-09 · Watch do Wappi tạo có thể chưa hiện khi mở tab ngay.** Web đọc mới mỗi request và làm mới
  trang sau thao tác trên Cảnh báo. Expo vô hiệu hóa đúng nhóm query sau thao tác cùng màn, nhưng
  `watchesQuery` dùng mặc định 30 giây. Luồng chat chỉ vô hiệu hóa hội thoại. Nếu danh sách watch vừa được
  đọc và Wappi tạo thêm rule, mở lại trong 30 giây có thể còn dùng bản cũ. Đề xuất vô hiệu hóa watch khi
  nhận kết quả tạo/hủy từ Wappi. Giữ pull-to-refresh và cách dùng cache khi offline.
  `W/features/insight/queries.ts:35-41`, `W/features/insight/actions.ts:90-91`,
  `A/src/features/alerts/queries.ts:50-54`, `A/src/lib/query-client.ts:8-12`,
  `A/src/features/copilot/hooks/use-chat.ts:74-77`, `A/src/screens/wappi/workspace.tsx:72-79`,
  `A/src/features/alerts/hooks/use-alert-mutations.ts:30-54`.

- **ALT-10 · Mẫu công suất lấy mốc mặc định khác khi thiếu lịch sử.** Khi dải tuần có dưới hai giờ dữ liệu,
  web dùng số W trực tiếp hiện tại, Expo dùng mẫu W bình quân cuối của dải tuần. Nếu công suất tức thời
  là 900 W nhưng bình quân giờ là 300 W, ngưỡng đề xuất khác nhau. Đề xuất lấy cùng số W trực tiếp và
  cùng quy tắc khi số đó vắng. Hai bên đã dùng cùng công thức khi đủ lịch sử.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/alerts/page.tsx:76-87`, `W/features/insight/templates.ts:19-26`,
  `A/src/screens/alerts/add-watch-sheet.tsx:89-102`, `A/src/features/alerts/templates.ts:18-25`,
  `A/src/features/stats/api.ts:90-93`.

- **STA-02 · So sánh tuần mất lựa chọn 7 ngày khi đủ lịch sử.** Web mặc định 7 ngày so với 7 ngày trước
  và cho chọn thêm 4 tuần so với 4 tuần trước khi có đủ 56 ngày. Expo tự chọn 4 tuần khi đủ 56 ngày.
  Từ mốc đó, người dùng mất chế độ đối chiếu từng ngày trong 7 ngày. Đề xuất giữ hai chế độ và cùng
  điều kiện dữ liệu.
  `W/features/energy/components/usage-compare.tsx:13-29`, `W/features/energy/components/usage-compare.tsx:45-67`,
  `A/src/screens/stats/usage.tsx:282-299`.

- **STA-03 · Xu hướng ngày dùng ngưỡng lịch sử và đường tham chiếu khác nhau.** Web cần 37 ngày trọn và
  vẽ bình quân trượt 7 ngày trên cửa sổ 30 ngày. Expo hiện từ một ngày trọn và chỉ tính tổng cùng tổng
  30 ngày trước khi đủ. Nhà có 10 ngày đọc thấy dữ liệu thật trên Expo mà web chưa mở biểu đồ. Đề xuất
  thống nhất quy tắc mở biểu đồ và dùng chung phép tính bình quân trượt. Nếu giữ chế độ lịch sử ngắn,
  ghi rõ số ngày đang có.
  `W/features/energy/components/daily-trend.tsx:7-32`, `W/features/energy/components/daily-trend.tsx:39-55`,
  `A/src/features/stats/days.ts:164-190`, `A/src/screens/stats/usage.tsx:249-262`.

- **STA-04 · Lỗi tải dự báo có thể chặn cả chi phí theo phòng.** Web dựng hàng chi phí từ thiết bị và
  hóa đơn, còn thông tin dự báo tải riêng. Expo đợi cả ba query và chặn màn nếu dự báo lỗi chưa có cache.
  Đề xuất hiển thị chi phí khi có thiết bị và hóa đơn, rồi báo lỗi và cho thử lại riêng phần dự báo.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:85-115`,
  `W/features/energy/components/room-spending.tsx:99-121`, `A/src/screens/stats/rooms.tsx:176-181`,
  `A/src/screens/stats/rooms.tsx:205-220`.

- **STA-05 · So sánh theo kỳ có thể dùng ngày 1 khi kỳ thật chưa tải xong.** Web chờ hóa đơn hiện tại,
  lấy ngày 1 khi hóa đơn thực sự vắng. Expo chỉ chờ dữ liệu ngày, dùng ngày 1 khi query hóa đơn đang tải
  hoặc lỗi chưa có cache, rồi hiện “kỳ này”. Với ngày chốt kỳ 15, cả hai dãy tích lũy tạm tính sai kỳ.
  Đề xuất đợi hóa đơn, hiện lỗi riêng cho chế độ theo kỳ và chỉ dùng tháng lịch khi kết quả API là `null`.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:136-145`,
  `W/features/billing/queries.ts:19-24`, `A/src/screens/stats/usage.tsx:216-243`,
  `A/src/screens/stats/usage.tsx:330-350`.

- **STA-06 · Trạng thái đổi dải công suất và dữ liệu so sánh khác web.** Web tải bốn dải cùng mốc `now`,
  mặc định dải đầu có dữ liệu, vẽ P50 và đánh dấu điểm cuối chưa đủ. Expo cố định mặc định 24 giờ,
  tải theo dải tại các mốc riêng và giữ biểu đồ dải cũ khi nút đã chọn dải mới. Expo còn thêm bình quân
  mẫu, độ lệch hôm nay và dải bất định. Đề xuất thống nhất dải mặc định, dùng cùng mốc đọc khi chuyển
  dải và ghi rõ dữ liệu cũ đang chờ cập nhật. Dùng chung quy tắc điểm cuối và các số liệu so sánh.
  `W/features/energy/queries.ts:118-162`, `W/features/energy/power.ts:5-7`,
  `W/features/energy/components/power-chart.tsx:67-91`, `A/src/features/stats/queries.ts:14-19`,
  `A/src/features/stats/api.ts:66-103`, `A/src/screens/stats/index.tsx:190-198`,
  `A/src/screens/stats/index.tsx:250`, `A/src/screens/stats/index.tsx:280-313`.

- **STA-07 · Dự báo hóa đơn có trên Thống kê web và ở tab Tiền trên Expo.** Web ghép hóa đơn hiện tại,
  dự báo và kỳ đã chốt gần nhất vào một mục Thống kê. Expo có chức năng ở Tiền, nhưng Thống kê không có
  số dự báo hoặc lối tắt đến đó. Nếu cần giữ cùng khả năng tra cứu từ Thống kê, nối đến màn Tiền hiện có
  và dùng lại query.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:68-82`,
  `A/src/screens/stats/index.tsx:338-377`, `A/src/screens/money/index.tsx:50-53`.

- **DEV-02 · Thiếu hai loại watch ở chi tiết thiết bị.** Web cho watch thời lượng, đỉnh công suất từng lần
  chạy và kWh/chi phí ngày. Với quyền theo ngày, web chỉ để kWh/chi phí ngày. Expo có bật, tắt và chạy lâu
  ở thiết bị toàn quyền, đồng thời ẩn toàn bộ thao tác watch ở quyền theo ngày. Đề xuất dùng lại bộ chọn
  metric và phép dựng ngưỡng theo `days`, giữ rule ngày cho member có quyền theo ngày.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/devices/[id]/page.tsx:248-270`,
  `W/features/insight/components/device-alerts.tsx:67-116`,
  `W/features/insight/components/device-alerts.tsx:132-145`, `A/src/screens/devices/detail.tsx:61-73`,
  `A/src/screens/devices/detail.tsx:414-427`, `A/src/screens/alerts/add-watch-sheet.tsx:69-78`,
  `A/src/screens/alerts/add-watch-sheet.tsx:91-104`, `A/src/features/alerts/templates.ts:43-72`.

- **DEV-03 · Chi tiết thiết bị đọc và hiện tập bất thường khác nhau.** Web lọc trang đầu của hộp thư,
  hiện mọi bất thường cùng thiết bị trong trang đó, gồm hàng đã giải quyết nếu có. Expo lật qua các
  trang chưa giải quyết cho đến khi tìm thấy một hàng, rồi chỉ hiện tiêu đề và feedback. Do đó Expo có
  thể tìm thấy bất thường nằm ngoài 5 dòng đầu, nhưng bỏ những bất thường khác và mất thao tác đánh dấu
  đã xem ở chi tiết. Đề xuất thống nhất tập theo thiết bị, số lượng, trạng thái và thao tác được hỗ trợ.
  `W/app/[locale]/(dashboard)/(pages)/dashboard/devices/[id]/page.tsx:214-235`,
  `W/features/insight/queries.ts:23-33`, `A/src/features/alerts/queries.ts:28-47`,
  `A/src/screens/devices/detail.tsx:154-155`, `A/src/screens/devices/detail.tsx:254-267`.

- **DEV-04 · Thứ tự và tìm kiếm danh sách thiết bị khác nhau.** Web mặc định theo tiền tháng giảm dần,
  có thể đổi cột sắp xếp và tìm theo giá trị các cột mặc định của bảng. Expo luôn đẩy “Khác” xuống cuối,
  xếp theo kWh rồi tên, và tìm tên hoặc phòng. Nếu “Khác” tiêu thụ nhiều nhất, web xếp đầu còn Expo xếp
  cuối. Đề xuất thống nhất thứ tự mặc định, tiêu chí tìm và các lựa chọn sắp xếp có ý nghĩa trên mobile.
  `W/features/energy/components/device-list.tsx:37-55`, `W/features/energy/components/device-list.tsx:114-142`,
  `R/packages/ui/src/components/hairline/data-table.tsx:432-434`, `A/src/features/devices/pricing.ts:5-27`,
  `A/src/screens/devices/index.tsx:61-69`.

- **DEV-05 · Biểu đồ ngày của thiết bị dùng các cửa sổ khác nhau.** Web lọc các ngày trong tháng cuối của
  API. Expo lấy tối đa 30 ngày mới nhất và nối phần dự báo, nên ngày 2 vẫn có số của tháng trước.
  Với một chuỗi toàn 0, Expo chuyển sang trạng thái rỗng, web vẫn truyền các ngày đó vào biểu đồ.
  Đề xuất thống nhất cửa sổ số đo và điều kiện rỗng. Nếu nối dự báo, giữ nhãn kỳ và mốc giữa hai dãy rõ ràng.
  `W/features/energy/components/device-days.tsx:19-38`, `A/src/features/devices/forecast-math.ts:60-81`,
  `A/src/screens/devices/detail.tsx:168-174`, `A/src/screens/devices/detail.tsx:307-344`.

- **DEV-06 · Chi tiết thiết bị thiếu ước tính năm.** Web tính từ kWh từ đầu tháng, phần ngày đã qua theo giờ
  Việt Nam và đơn giá, rồi chiếu ra 365 ngày. Expo chỉ hiện tiền tháng và phần điện của nhà khi có giá.
  Đề xuất dùng chung công thức năm nếu chỉ số này vẫn thuộc chi tiết thiết bị.
  `W/features/energy/queries.ts:246-257`, `W/features/energy/queries.ts:260-272`,
  `W/features/energy/components/device-stats.tsx:42-65`, `A/src/screens/devices/detail.tsx:162-166`,
  `A/src/screens/devices/detail.tsx:271-303`.

## MINOR

- **ALT-11 · Biên hợp đồng phân trang khác nhau.** Cả hai dùng `X-Total-Count`. Web coi header thiếu hoặc
  sai là 0, Expo ném `ContractError` và làm lỗi lần tải. Web dùng trang 5 dòng và ép số trang về trang cuối.
  Expo dùng offset 20 dòng, tăng theo số dòng thô và bỏ qua kind lạ. Chính sách lỗi nên được thống nhất.
  Hai kích cỡ trang có thể giữ theo cách điều hướng đang dùng.
  `W/features/insight/alert-page.ts:1-24`, `W/features/insight/server.ts:19-28`,
  `W/features/insight/schemas.ts:21-48`, `A/src/features/alerts/api.ts:16-44`,
  `A/src/features/alerts/queries.ts:15-25`, `A/src/features/alerts/schemas.ts:24-41`.

- **ALT-12 · Cùng payload nhưng số và phản hồi có lời khác.** Web chuyển boolean sang chuỗi cho ICU,
  định dạng số theo kiểu của từng chuỗi và giải thích tác dụng riêng của `not_anomaly`. Expo giới hạn 2
  chữ số thập phân, làm tròn W/VND ở một số trường và phản hồi chung “đã ghi nhận”. Ví dụ ngưỡng 812,4 W
  trong `watch_hit` thành 812 W trên Expo. Đề xuất một bộ fixture vi/en cho số, giờ và phản hồi theo verdict.
  `W/features/insight/alert-values.ts:14-25`, `W/messages/vi/insight.json:19-25`,
  `W/messages/en/insight.json:23-25`, `W/messages/en/insight.json:57-61`,
  `W/features/insight/components/alert-feedback.tsx:20-35`,
  `A/src/features/alerts/presentation.ts:36-56`, `A/src/features/alerts/components/alert-feedback.tsx:22-31`,
  `A/src/i18n/locales/areas/alerts.en.json:98-102`.

- **STA-08 · Chi phí tải nền “mỗi kỳ” trên Expo mặc định 30 ngày.** Web chỉ ước tính năm.
  Expo thêm tiền theo `24 × 30` và ghi “mỗi kỳ”. Kỳ 28 hoặc 31 ngày vẫn cho cùng số tiền khi W và giá giữ
  nguyên. Đề xuất đổi nhãn thành “30 ngày” hoặc dùng độ dài kỳ thực tế.
  `W/features/energy/components/standby.tsx:30-43`, `A/src/screens/stats/standby.tsx:29-51`,
  `A/src/i18n/locales/areas/stats.en.json:84`.

- **STA-09 · Trạng thái thiếu cohort khác nhau.** Web ẩn nhóm khi API trả `cohort_too_small` hoặc thiếu
  kWh nhà mình. Expo giữ lối vào So sánh và có trạng thái riêng cho hai trường hợp. Giữ cách điều hướng
  mobile nếu cần, dùng chung tiêu chí có dữ liệu và thông điệp theo nguyên nhân ở nơi mở mục.
  `W/features/insight/queries.ts:14-20`, `W/app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:150-159`,
  `A/src/features/stats/api.ts:147-161`, `A/src/screens/stats/index.tsx:345-356`,
  `A/src/screens/stats/peers.tsx:124-139`.

- **DEV-07 · Nhật ký lần chạy dùng thứ tự và mốc khác.** Web sắp dòng cũ đến mới theo giờ kết thúc, hoặc
  giờ bắt đầu với lần đang chạy. Expo sắp mới đến cũ theo giờ bắt đầu và ghi cả hai mốc cho lần đã xong.
  Đề xuất dùng chung quy tắc chọn mốc để hai nơi cùng xác định được lần chạy gần nhất.
  `W/features/energy/components/device-timeline.tsx:30-52`, `A/src/features/devices/power-runs.ts:54-60`,
  `A/src/screens/devices/runs.tsx:119-121`, `A/src/screens/devices/runs.tsx:193-209`.

## Các chức năng đã khớp

- **Dữ liệu cảnh báo.** Cùng `GET /insights/alerts`, định danh và thời điểm ISO của các loại đang hỗ trợ,
  ba trạng thái, ba mức độ và `feedback=null` mặc định. `W/features/insight/server.ts:19-28`,
  `W/features/insight/schemas.ts:20-49`, `A/src/features/alerts/api.ts:19-29`,
  `A/src/features/alerts/schemas.ts:3-33`.
- **Nhận diện model và nội dung theo ngày.** Cùng hai kind có feedback, fallback signal `daily`,
  mặc định watch cũ chạy một lần, giờ Việt Nam và chỉ thêm giải thích thời tiết khi `weather_kwh > 0`.
  `W/features/insight/alert-values.ts:14-25`, `W/features/insight/alert-values.ts:28-47`,
  `W/features/insight/components/alert-list.tsx:16-17`, `W/features/insight/components/alert-list.tsx:65-72`,
  `W/features/insight/components/alert-list.tsx:119-137`, `A/src/features/alerts/presentation.ts:8`,
  `A/src/features/alerts/presentation.ts:20-24`, `A/src/features/alerts/presentation.ts:59-113`.
- **Ghi nhận và feedback khi thành công.** Cùng `PATCH {status: acknowledged}` và `POST {verdict}`.
  Owner/member có thể gửi, viewer không có nút gửi. Web refresh, Expo vô hiệu hóa các query inbox liên quan.
  `W/features/insight/server.ts:31-50`, `W/features/insight/actions.ts:25-50`,
  `W/features/home/queries.ts:21`, `A/src/features/alerts/api.ts:56-69`,
  `A/src/features/alerts/hooks/use-alert-mutations.ts:12-27`, `A/src/screens/alerts/index.tsx:60-61`,
  `A/src/features/alerts/components/alert-feedback.tsx:31-44`.
- **Nguồn và phép tính mẫu.** Cùng tối đa 30 ngày trọn, 12 kỳ đã chốt, đỉnh mỗi giờ từ dải tuần,
  làm tròn giá ngày, đổi VND sang kWh đến 0,1 kWh, phân vị 75% cho ngưỡng và fallback từ số hiện tại khi
  thiếu lịch sử. Cùng bỏ nguồn công suất ở quyền theo ngày, bỏ “Khác” khỏi mẫu thiết bị và ép lặp với rule
  thiết bị.
  `W/features/insight/sources.ts:4-7`, `W/features/insight/sources.ts:41-119`,
  `W/features/insight/templates.ts:19-35`, `W/features/insight/alert-devices.ts:12-27`,
  `W/app/[locale]/(dashboard)/(pages)/dashboard/alerts/page.tsx:76-87`,
  `A/src/features/alerts/sources.ts:4-7`, `A/src/features/alerts/sources.ts:41-119`,
  `A/src/features/alerts/templates.ts:18-33`, `A/src/features/alerts/templates.ts:107-116`,
  `A/src/screens/alerts/add-watch-sheet.tsx:69-104`.
- **Đọc, tạo và hủy watch.** Cùng API và lọc `active` hoặc `broken` trước khi áp dụng ngoại lệ
  về quyền theo ngày. Schema ghi trùng tập metric, toán tử, số hữu hạn, nhãn 1–200 ký tự đã trim,
  UUID tùy chọn, ngày ISO và cờ lặp. Khi ghi thành công, cả hai cập nhật danh sách. Expo xác thực
  response chặt hơn với chuỗi Decimal và UUID. Web kiểm tra UUID trước khi ghi seen/feedback/hủy,
  Expo lấy ID đã parse lúc đọc và verdict từ tập nút.
  `W/features/insight/server.ts:53-74`, `W/features/insight/schemas.ts:59-106`,
  `W/features/insight/actions.ts:66-91`, `W/features/insight/actions.ts:140-150`,
  `A/src/features/alerts/api.ts:48-53`, `A/src/features/alerts/api.ts:72-86`,
  `A/src/features/alerts/schemas.ts:44-111`, `A/src/features/alerts/hooks/use-alert-mutations.ts:30-54`.
- **Cài đặt cảnh báo tự động.** Hai cờ `notify_anomaly` và `notify_tier` đều có thao tác lưu. Web đặt
  công tắc ngay trong Theo dõi, Expo dẫn tới Cài đặt thông báo. `W/features/insight/components/auto-alerts.tsx:11-45`,
  `A/src/screens/alerts/index.tsx:268-274`, `A/src/screens/settings/notifications.tsx:154-183`.
- **Nguồn thống kê ngày và công suất.** Cùng `/energy/series`, Wh chia 1.000, mốc ngày Việt Nam, 90 ngày
  lịch cho thống kê ngày, điền 0 sau ngày đầu có dữ liệu và dùng overview cho hôm nay ở quyền theo ngày.
  Các dải công suất 1/7/30/90 ngày dùng giới hạn 96/168/120/90, `avg_w` và baseline P50 theo giờ cho dải ngày.
  `W/features/energy/queries.ts:75-115`, `W/features/energy/queries.ts:118-162`,
  `A/src/features/stats/api.ts:66-143`, `A/src/features/stats/days.ts:101-124`,
  `A/src/features/stats/expected.ts:6-11`, `A/src/features/stats/expected.ts:31-44`.
- **Ghép kỳ thống kê.** Cùng loại hôm nay khỏi so sánh tuần, cộng cặp cửa sổ cùng độ dài và dịch về
  tháng trước khi ghép ngày của kỳ. Tích lũy gồm hôm nay, phần trăm chỉ dùng ngày đã trọn và cần kỳ
  trước lớn hơn 0. `W/features/energy/days.ts:6-10`, `W/features/energy/days.ts:52-67`,
  `W/features/energy/components/cycle-compare.tsx:34-45`, `A/src/features/stats/days.ts:20-24`,
  `A/src/features/stats/days.ts:71-89`, `A/src/features/stats/days.ts:144-161`.
- **Tải nền.** Cùng bỏ `min_w <= 0`, lấy trung vị của 7 ngày có mẫu trước hôm nay, giữ tối đa 30 mẫu
  để vẽ và ước tính năm bằng 8.760 giờ. Cả hai bỏ dữ liệu này ở quyền theo ngày.
  `W/features/energy/queries.ts:93-99`, `W/features/energy/days.ts:18-27`,
  `W/features/energy/components/standby.tsx:9`, `W/features/energy/components/standby.tsx:30-43`,
  `A/src/features/stats/days.ts:32-39`, `A/src/features/stats/days.ts:107-112`,
  `A/src/screens/stats/standby.tsx:29-51`, `A/src/screens/stats/standby.tsx:112-132`.
- **Cohort có dữ liệu.** Cùng `/insights/cohort` với cửa sổ backend 30 ngày trọn, nội suy theo
  p10/p33/p66/p90, trung vị là trung bình p33 và p66, ngưỡng diễn đạt “dùng nhiều hơn” là 50%.
  `W/features/insight/server.ts:15-17`, `W/features/insight/cohort.ts:7-26`,
  `W/features/insight/components/peer-compare.tsx:19-40`, `A/src/features/stats/api.ts:148-154`,
  `A/src/features/stats/cohort.ts:12-52`, `B/services/core/app/modules/insight/routes/cohort.py:14-23`.
- **Nhóm chi phí đã dùng.** Cùng `/energy/devices`, kWh tháng nhân đơn giá của kỳ hoặc fallback 2.700
  đ/kWh, bỏ nhóm có số tiền không dương, giữ thiết bị riêng nếu phòng chỉ có một thiết bị và sắp chi phí
  giảm dần. `W/features/energy/server.ts:44-47`, `W/features/energy/queries.ts:176-177`,
  `W/features/energy/queries.ts:209-234`, `W/features/energy/rooms.ts:10-38`,
  `A/src/features/stats/api.ts:164-169`, `A/src/features/stats/rooms.ts:30-92`, `A/src/lib/pricing.ts:7-15`.
- **Thiết bị và dự báo cơ bản.** Cùng `/energy/devices` và `/energy/devices/{id}`, quy đổi W làm tròn
  khi hiển thị, cùng `home_share` ở chi tiết khi số tiền hiện được, cùng chuỗi công suất 5 phút và
  lần chạy từ API. Dự báo chi tiết chọn cùng thiết bị, cùng 7 ngày tới, kWh/P10/P90 và tiền phần còn lại
  theo kỳ dự báo.
  `W/features/energy/server.ts:44-61`, `W/features/energy/queries.ts:246-255`,
  `W/features/energy/components/device-stats.tsx:20-65`, `W/features/billing/components/device-forecast.tsx:78-115`,
  `A/src/features/devices/api.ts:12-27`, `A/src/screens/devices/runs.tsx:119`,
  `A/src/screens/devices/detail.tsx:156-166`, `A/src/screens/devices/detail.tsx:271-302`,
  `A/src/features/devices/components/device-forecast-card.tsx:94-168`.

## Việc còn cần xác nhận

- Số liệu và hành vi trong báo cáo dựa trên đọc mã. Chưa kiểm trên thiết bị, API đang chạy hay cache sau đổi
  mạng hoặc đổi nhà. Expo dùng trạng thái offline, dữ liệu cache và kéo làm mới. Web đọc theo request bằng
  `React.cache`, có Suspense và trạng thái không có nhà. Trong các query đã đọc, không thấy polling hoặc SSE
  dành riêng cho ba màn. Thay đổi cỡ trang, nhóm theo ngày, tab Tiền và dữ liệu preview có thể là quyết định
  sản phẩm cần xác nhận.
- Nên trích các hàm thuần ngày Việt Nam, ngưỡng watch, cohort, giá thiết bị và nhóm phòng để chia sẻ.
  Fixture dùng chung cần có kỳ ngày 15 qua đầu tháng, một ngày trước ngày chốt, quyền theo ngày,
  lịch sử 0/14/37/56 ngày và dữ liệu phân trang có trạng thái xen kẽ.

Chỉ tạo báo cáo này. Không chạy build hoặc bộ test, không sửa mã ứng dụng và không commit.
