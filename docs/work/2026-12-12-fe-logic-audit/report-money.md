# Audit logic tiền, kế hoạch và chi phí thiết bị

Ngày 12/12/2026. Mốc HEAD khi đọc mã: web `e1797f9`, Expo `21a00b7`. Các dẫn chiếu Web tính từ
`wattprint-nextjs/apps/dashboard`, App từ `wattprint-expo/src`. Phạm vi theo [brief tiền](brief-money.md)
và [brief chung](brief-common.md).

**7 MUST, 11 SHOULD, 2 MINOR.** Cả hai lấy tổng hóa đơn có VAT và số dự báo cuối kỳ từ cùng API.
Sai lệch chính nằm ở cách app ghép khoảng thời gian, diễn giải bậc giá và tính tiến độ.

## Phát hiện

| Mã, mức | Chức năng | Web | App | Đề xuất |
| --- | --- | --- | --- | --- |
| MON-01 MUST | Dự báo tiền phòng và thiết bị đến cuối kỳ | Tính chi phí **tháng lịch** từ `month_kwh`. Dự báo thiết bị hiển thị riêng phần còn lại của **kỳ hóa đơn**. `features/energy/queries.ts:222-234`, `app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:85-115`, `features/billing/components/device-forecast.tsx:108-115`. | Dòng “Cuối kỳ” cộng `monthKwh × đơn giá` với `forecastRemaining`. Với kỳ 15/11–14/12, xem ngày 05/12 thì phần đã dùng thiếu 15–30/11. Xem ngày 25/11 thì phần đã dùng chứa cả 01–14/11. `features/stats/rooms.ts:78-92`, `screens/stats/rooms.tsx:126-134,304-309`, `i18n/locales/areas/stats.vi.json:70`. | Hiển thị riêng tiền tháng lịch và dự báo phần còn lại. Nếu cần tổng cuối kỳ, lấy chi phí thiết bị từ đầu kỳ hóa đơn trước khi cộng. |
| MON-02 MUST | Bậc cuối kỳ trên thẻ Tiền | Dùng `forecast.tier` cho bậc kết thúc. Dùng `next.tier`, ngày và xác suất ở cảnh báo vượt bậc kế tiếp. `features/billing/components/bill-forecast.tsx:234-235,280-305`. | Thẻ ghép **tiền cuối kỳ** với `next.tier`. Ví dụ `tier = 4`, `next.tier = 2` cho dòng “lên bậc 2”. Khi `next = null`, tiêu đề bỏ bậc cuối kỳ. `screens/money/forecast-summary.tsx:35-50,121-143`, `i18n/locales/areas/money.vi.json:26`. | Dùng `forecast.tier` trong tóm tắt cuối kỳ. Dành `next` cho cảnh báo riêng. |
| MON-03 MUST | Mục tiêu và phần trăm kế hoạch | Quy đổi tổng kWh mục tiêu và kWh tiết kiệm bằng biểu giá bậc thang ở mức dự báo lưu trong kế hoạch. Phần trăm bằng tiền đã tiết kiệm chia tiền mục tiêu. Chi tiết lịch sử cũng áp công thức này. `features/plan/components/plan-progress.tsx:54-89,141-171`, `features/plan/components/plan-record.tsx:38-45,77-106`. | Thanh tiến độ trên trang kế hoạch, lịch sử chi tiết và thẻ Tiền dùng tỷ lệ kWh. Với dự báo 55 kWh, mục tiêu 10 kWh, tiết kiệm 3 kWh và hai bậc 2.000/3.000 đồng qua mốc 50 kWh, app cho 30% và web cho 36%. Tiền tổng hợp ở danh sách lịch sử dùng công thức theo bậc nhưng chi tiết vẫn chỉ có kWh. `features/plan/presentation.ts:40-47`, `screens/plan/plan-progress.tsx:41-52,79-84`, `screens/plan/history.tsx:48-63,154-156`, `screens/money/index.tsx:54-63`. | Dùng chung hàm thuần tính tiền mục tiêu, kết quả và tỷ lệ từ dự báo của kế hoạch, bậc giá và VAT. Giữ số kWh khi thiếu biểu giá và ghi rõ đơn vị. |
| MON-04 MUST | Màu và thang bậc | Dùng một màu theo `tier_no` trên các cách xem. Đoạn bậc mở kéo tới 110% mức kWh lớn hơn giữa thực tế và dự báo. `features/billing/tier-color.ts:1-3`, `features/billing/forecast.ts:72-96`, `features/billing/components/bill-forecast.tsx:238-259`. | Mọi bậc dùng cùng `primary`. App đặt độ rộng bậc mở bằng độ rộng bậc hữu hạn trước đó rồi kẹp cả hai mốc tại cuối trục. Hai mốc trên trần giả có cùng tọa độ dù khác kWh. Mốc dự báo đúng ranh giới còn được đặt sang bậc sau bởi `>=`, trong khi bậc kết thúc dùng khoảng `(from, to]`. `features/billing/components/tier-ladder.tsx:29-68,89-92,136-145`, `features/plan/math.ts:21-23`. | Dùng quy tắc màu và miền trục của web. Đặt mốc hiện tại theo bậc hiện tại của API, mốc cuối kỳ theo bậc dự báo của API. |
| MON-05 MUST | Ngày vượt bậc trên đường dự báo | Dùng ngày `next.on` từ API, diễn giải theo giờ Việt Nam. Web không suy ngày vượt bậc từ một đường kWh nội suy. `features/billing/schemas.ts:65-73,97-103`, `features/billing/components/bill-forecast.tsx:275-305`. | App vẽ đường nội suy tuyến tính từ kWh thực đo cuối cùng đến kWh cuối kỳ và thêm đường ngưỡng lấy từ API. Với 60 kWh ngày 15/11, dự báo 140 kWh ngày 14/12 và ngưỡng 100 kWh, đường vẽ vượt ngưỡng ngày 30/11 dù dữ liệu thẻ có thể báo 20/11. `features/billing/forecast.ts:186-214`, `screens/money/forecast-summary.tsx:130-145,193-209`. | Đánh dấu ngày chuyển bậc theo API. Khi chưa có chuỗi dự báo ngày, tránh dùng giao điểm của đường minh họa để biểu diễn ngày vượt bậc. |
| MON-06 MUST | Khả năng đọc số tiền đến đồng | Hiển thị VND đến đồng trên dự báo, bảng lịch sử và số tiền thiết bị. `features/billing/components/bill-forecast.tsx:46-50,209-213`, `features/billing/components/past-bills.tsx:24-27,83-88`, `features/energy/components/device-stats.tsx:42-46`. | Tiêu đề dự báo chi tiết và chi phí thiết bị chi tiết chỉ cho số rút gọn. Ví dụ 12.549 đồng thành `13k đ`. Hóa đơn hiện tại và khoản lịch sử đang chọn có số đầy đủ. `lib/format.ts:10-30`, `screens/money/forecast-summary.tsx:102-119`, `screens/devices/detail.tsx:162-165,291-301`, `screens/money/past-bills-view.tsx:65-72`. | Giữ số rút gọn ở dòng tóm tắt và hiển thị số VND đầy đủ trong chi tiết. |
| MON-07 MUST | Kỳ của tiền theo thiết bị | Tên cột và chỉ số chi tiết đều nói rõ “tháng này”. Tử số là kWh tháng lịch của thiết bị. `features/energy/queries.ts:222-234,260-272`, `messages/en/energy.json:48,84-86`, `messages/vi/energy.json:84-86`. | Cũng dùng `month_kwh` nhưng gọi “Kỳ này” ở chi tiết và “This period” trong danh sách tiếng Anh. Người dùng kỳ chốt giữa tháng dễ đọc thành chi phí từ ngày chốt. `features/devices/schemas.ts:170-176`, `screens/devices/detail.tsx:162-165,291-301`, `i18n/locales/areas/devices.vi.json:37`, `i18n/locales/areas/devices.en.json:5-6,37`. | Gọi “tháng này” trong cả hai ngôn ngữ. Kiểm tra kỳ bắt đầu ngày 15. |
| MON-08 SHOULD | Đối soát hóa đơn đang chạy | Hiện ngày đầu/cuối kỳ, kWh và tiền hôm nay. Bảng bậc hiện khoảng kWh, đơn giá, kWh đã dùng và số tiền từng bậc, cộng với VAT. `features/billing/components/bill-overview.tsx:79-100`, `features/billing/components/tier-ladder.tsx:52-132`. | Tab Tiền chính dùng ngày thứ mấy trong kỳ, tiền lũy kế và bình quân theo ngày. Thang bậc không có các dòng tiền từng bậc. Tổng trước VAT, VAT và tổng tiền nằm trong sheet giải thích dự báo, sheet chỉ mở được khi đã có dự báo. `screens/money/index.tsx:109-115,162-211`, `screens/money/forecast.tsx:91,273-279`, `screens/money/how-forecast-sheet.tsx:120-155`. | Cho xem dữ liệu hóa đơn đã nhận kể cả khi chưa đủ dữ liệu dự báo. Với kỳ đổi giá, chú thích rõ bậc hiện hành và tổng đã tính qua nhiều biểu giá. |
| MON-09 SHOULD | Ngày bắt đầu kế hoạch | Bộ chọn cho chọn từ ngày sớm nhất được phép tới hôm nay. Backend chấp nhận từ `earliest_start` tới `min(today, period_end)`. `app/[locale]/(dashboard)/(pages)/dashboard/plan/page.tsx:92-103`, `features/plan/components/plan-builder.tsx:338-349`. | Chỉ liệt kê 7 ngày gần nhất. Ngày 25/11 với `earliest_start = 15/11`, app cho tới 19/11, bỏ 15–18/11 dù hợp lệ. `features/plan/presentation.ts:8-14`, `screens/plan/new.tsx:223-229,341-359`. | Cho chọn hết khoảng backend cho phép và giữ trần ngày kết thúc kỳ. |
| MON-10 SHOULD | Mức cắt tải nền | Cho chỉnh mỗi 5 W trong khoảng 5 W tới tải nền làm tròn xuống, ngoài các mức gợi ý. `features/plan/math.ts:42-59`, `features/plan/components/plan-builder.tsx:224-249`. | Chỉ cho chọn mức mặc định và ba mức gợi ý, nên bỏ các mức hợp lệ như 35 W khi tải nền là 100 W. `screens/plan/new.tsx:388-403`. | Bổ sung điều khiển bước 5 W trong cùng min/max. |
| MON-11 SHOULD | So sánh hành động trong kế hoạch | So kWh/ngày với dự kiến đã lưu của từng thiết bị. Khi thiếu, lấy dữ liệu NILM so với baseline trước kế hoạch. Với tải nền, so W hiện tại với W lúc bắt đầu. Trong phần theo tuần, web có kWh chênh lệch của nhà và dải nhiễu tuần. `features/plan/math.ts:199-224`, `features/plan/components/plan-progress.tsx:90-104,218-240,547-590`. | Đếm số ngày đạt `action.kwh / duration` chỉ từ `days[].devices`. Tải nền và thiết bị không có dự báo đã lưu luôn rơi vào “chưa đo”. Biểu đồ tuần tính bình quân kWh thực tế, vẽ một đường giới hạn cố định thay cho đối chiếu từng tuần với kỳ vọng. `features/plan/presentation.ts:16-37`, `screens/plan/plan-progress.tsx:55-64,95-145`. | Dùng `deviceVs` đã có trong app, nối dữ liệu ngày của thiết bị và tải nền, rồi hiển thị rõ cơ sở đối chiếu và dải nhiễu. |
| MON-12 SHOULD | Dừng và xem lại kế hoạch | Trang lịch sử cho biết chạy trọn kỳ hay dừng sau bao nhiêu ngày. Chi tiết cho biết số ngày đã đo trên tổng thời lượng. `features/plan/components/plan-history.tsx:48-76`, `features/plan/components/plan-record.tsx:108-116`. | Danh sách gọi `outcomeOf` nhưng chỉ hiện kWh và verdict. Chi tiết đọc chế độ `readOnly` dùng cùng thẻ đang chạy và không nhận thời điểm dừng. `screens/plan/history.tsx:30-40,104-118,152-156`, `screens/plan/plan-progress.tsx:28-51,69-84`. | Hiện `whole`, `ranDays` và số ngày đo của bản ghi kết thúc. |
| MON-13 SHOULD | Lỗi khi dừng kế hoạch | Action bắt mọi HTTP 4xx và gọi refresh. Từ chối quyền hoặc mất nhà có thể được trả về như thao tác dừng thành công. `features/plan/actions.ts:32-41`, `lib/errors.ts:13-19`. | Chỉ coi `404 plan_not_found` là đã dừng từ trước. Lỗi khác giữ dữ liệu và hiện banner. Khi thành công cập nhật cache hiện tại thành `null`, rồi invalidate nhóm kế hoạch theo nhà. `features/plan/api.ts:74-80`, `features/plan/hooks/use-plan-mutations.ts:23-34`, `screens/plan/index.tsx:74-77,105-114`. | Thống nhất phân loại kết quả theo app. Chỉ coi mã `plan_not_found` là dừng lặp hợp lệ. |
| MON-14 SHOULD | Ước tính năm theo thiết bị và thứ tự danh sách | Tính tiền năm bằng tốc độ từ đầu tháng Việt Nam nhân 365 ngày. Danh sách mặc định theo tiền tháng giảm dần, có tìm kiếm và phân trang 10 dòng. `features/energy/queries.ts:246-271`, `features/energy/components/device-stats.tsx:48-55`, `features/energy/components/device-list.tsx:114-140`. | Chi tiết dừng ở tiền tháng. Danh sách lọc tại chỗ theo tên/phòng, đẩy thiết bị chưa nhận dạng xuống cuối trước khi sắp theo kWh tháng. API hai bên lấy toàn bộ danh sách, phân trang web ở giao diện. `screens/devices/detail.tsx:270-304`, `screens/devices/index.tsx:61-70`, `features/devices/pricing.ts:5-28`. | Dùng chung phép tính theo tốc độ tháng nếu cần parity chi tiết. Đặt nhóm “chưa nhận dạng” riêng hoặc sắp chung theo đúng tên tiêu chí “theo chi phí”. |
| MON-15 SHOULD | Chi theo phòng khi lỗi dự báo | Tiền tháng tải từ hóa đơn và danh sách thiết bị. Phần bổ sung dự báo có `Suspense` và biên lỗi riêng. `app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:85-115`, `features/energy/components/room-spending.tsx:32-40,89-135`. | Nếu truy vấn dự báo lỗi, chờ hoặc tạm dừng khi chưa có cache, app chặn cả phần tiền tháng dù hai truy vấn chính đã có kết quả. `screens/stats/rooms.tsx:176-181,205-219`. | Tách trạng thái tải/lỗi của dữ liệu dự báo khỏi số tiền tháng, như web. |
| MON-16 SHOULD | Hành động từ gợi ý dự báo thiết bị | Mỗi gợi ý có liên kết thêm đúng `device_id.key` vào kế hoạch. `features/billing/components/device-forecast.tsx:275-305`. | Sheet dự báo thiết bị hiện tên gợi ý, kWh, tiền và bậc tránh được nhưng không có thao tác thêm. Bộ chọn kế hoạch đã nhận danh sách `add`. `screens/money/device-forecast-sheet.tsx:188-214`, `screens/plan/new.tsx:68-71,216-217`. | Nối dòng gợi ý với luồng thêm vào kế hoạch bằng cùng mã hành động. |
| MON-17 SHOULD | Mốc thời gian và dữ liệu cache | Billing và plan khử truy vấn trùng trong một request. Đếm ngày từ `data.now` của lượt đọc dashboard. `features/billing/queries.ts:15-62`, `features/plan/queries.ts:10-52`, `app/[locale]/(dashboard)/(pages)/dashboard/bill/page.tsx:33-56`, `app/[locale]/(dashboard)/(pages)/dashboard/plan/page.tsx:91-102`. | Query thường giữ fresh 30 giây, có kéo làm mới, cache plan có `homeId`. Màn tạo lấy “hôm nay” từ `basis.dataUpdatedAt`, màn tiến độ giữ thời gian lúc mount, nên sau nửa đêm Việt Nam có thể lệch ngày giữa hai màn. Tiền dùng thời điểm cache hóa đơn, dự báo là query độc lập. `lib/query-client.ts:8-13`, `features/billing/queries.ts:5-36`, `features/plan/queries.ts:5-35`, `screens/plan/new.tsx:164-179,223-229`, `screens/plan/plan-progress.tsx:41-51`, `screens/money/index.tsx:68-70,109-116`. | Tính ngày UI từ đồng hồ Việt Nam cập nhật theo vòng đời màn hình. Khi qua ranh giới kỳ, làm mới bill/forecast trước khi ghép các số khác kỳ. Giữ ngày snapshot riêng để ghi rõ độ mới của dữ liệu. |
| MON-18 SHOULD | Trình bày mục tiêu khi tạo kế hoạch | Hiện tiền và bậc tránh được của từng gợi ý, kWh mục tiêu cùng khoảng ước tính, và hóa đơn trước/sau kế hoạch. `features/plan/components/plan-builder.tsx:163-193,267-328`. | Dòng chọn hiển thị kWh và số ngày. Tổng tiền tiết kiệm chỉ hiện ở chân trang, thiếu hai tổng hóa đơn và kWh trung tâm khi có khoảng. `screens/plan/new.tsx:252-260,291-315,375-387`. | Đưa lại số tiền từng gợi ý và cặp trước/sau theo cùng phép tính tổng. Khi có khoảng, ghi riêng kWh trung tâm dùng để tính tiền. |
| MON-19 MINOR | Số kỳ lịch sử và mẫu số 0 | Bảng lấy 6 kỳ gần nhất, hiện ngày đầu/cuối ở từng hàng và chia tỷ lệ cho tháng trước kể cả khi số tiền bằng 0. `features/billing/components/past-bills.tsx:11,44-47,65-88`. | Hiện tối đa 12 kỳ, tóm tắt bằng tháng bắt đầu. Ngày đầu/cuối nằm trong kỳ đang chọn. Bỏ phần trăm khi kỳ trước bằng 0, tránh Infinity/NaN. `features/billing/forecast.ts:27,95-96,224-246`, `screens/money/past-bills-view.tsx:65-85,127-158`. | Giữ chặn chia cho 0 ở cả hai. Chốt số kỳ theo mục đích từng màn và giữ khoảng ngày thật ở chi tiết. |
| MON-20 MINOR | Ngôn ngữ tên hành động đang chạy | Dùng tên dịch theo ngôn ngữ hiện tại khi còn gợi ý tương ứng, và luôn dịch tên hành động tải nền. `features/plan/components/savings-plan.tsx:19-25`, `features/plan/components/plan-progress.tsx:78-81,293-299`. | Hiện `action.label` đã lưu khi tạo, nên đổi vi/en vẫn có thể thấy nhãn cũ trong kế hoạch đang chạy. `screens/plan/new.tsx:150-157,237-244`, `screens/plan/plan-progress.tsx:121-129`. | Tra nhãn hiện tại bằng mã hành động, giữ nhãn đã lưu làm giá trị dự phòng. |

## Logic đã khớp

- **Đọc hóa đơn và dự báo.** Cùng gọi bốn GET `/billing/current`, `/billing/history`, `/billing/forecast` và
  `/billing/devices/forecast`, không truyền ngày hay trang. Cả hai đọc tiền hiện tại có VAT và đầu/cuối kỳ từ API.
  Web `features/billing/server.ts:14-31`, `features/billing/schemas.ts:15-31,35-46`.
  App `features/billing/api.ts:44-94`, `features/billing/schemas.ts:36-52,94-101,278-343`.
- **Ngày kỳ và so kỳ đã qua.** Ngày đầu và cuối kỳ tính theo UTC+7, tính cả hai biên. So kWh hai kỳ theo
  số ngày đã kết thúc và dùng ngày 1 khi thiếu kỳ hóa đơn. Web `features/billing/forecast.ts:54-65`,
  `features/energy/components/cycle-compare.tsx:34-45`, `app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:136-145`.
  App `features/billing/forecast.ts:29-37`, `features/stats/days.ts:140-161`, `screens/stats/usage.tsx:330-340`.
- **Độ tin cậy và thay đổi dự báo.** Dùng cùng ngưỡng ngày, phần kỳ đã qua, ngưỡng tiền thay đổi và xếp lý do
  theo trị tuyệt đối. Cả hai lấy P10/P90 từ API và dùng mốc 95% cho nhãn ngắn về bậc kế tiếp.
  Web `features/billing/forecast.ts:5-51,99-103`, `features/billing/components/bill-forecast.tsx:280-305`.
  App `features/billing/forecast.ts:24-74`, `screens/money/forecast-summary.tsx:94-145`.
- **Lịch sử và VAT.** Các kỳ mới đứng trước ở danh sách và nhắc thiếu số đo dưới 95%. Phần tổng hiện đúng số
  trước VAT, VAT, có nhãn VAT hỗn hợp và tổng có VAT khi hiển thị. Web `features/billing/components/past-bills.tsx:44-76`,
  `features/billing/components/tier-ladder.tsx:113-132`. App `features/billing/schemas.ts:4`,
  `features/billing/forecast.ts:224-246`, `screens/money/past-bills-view.tsx:127-138`,
  `screens/money/how-forecast-sheet.tsx:44-48,120-145`.
- **Đơn giá ưu tiên và gộp phòng.** `amount_total / bill.kwh` gồm VAT. Thiết bị và phòng dùng 2.700 đ/kWh
  nếu API đã trả không có hóa đơn hoặc hóa đơn chưa có kWh. Nhân với kWh tháng lịch của từng thiết bị,
  loại khoản không dương, gộp phòng và xếp tổng/chi tiết giảm dần. Web `lib/price.ts:1-10`,
  `features/energy/queries.ts:176-177,209-234,260-272`, `features/energy/rooms.ts:10-38`.
  App `lib/pricing.ts:1-15`, `screens/devices/index.tsx:66-70`, `screens/devices/detail.tsx:162-165`,
  `features/stats/rooms.ts:30-92`.
- **Dự báo thiết bị.** Cùng dùng tiền/kWh phần còn lại và dữ liệu bảy ngày của API, cộng các ngày có dự báo,
  lấy P90 hoặc P50 để đặt thang và so với mức thường theo cùng quy tắc làm tròn tới phần trăm.
  Web `features/billing/device-forecast.ts:7-50`, `features/billing/components/device-forecast.tsx:87-115`.
  App `features/devices/forecast-math.ts:13-57`, `screens/money/device-forecast-sheet.tsx:43-53,70-81`.
- **Đọc và ghi kế hoạch.** Cùng endpoint current, basis, history và record, POST và DELETE cùng API. Payload
  gồm `start_on` và 1–3 hành động với cùng trường, UUID thiết bị hoặc null, tên 1–200 ký tự, số không âm.
  Backend dùng membership, gồm viewer demo, và chỉ dừng kế hoạch của người gọi trong nhà hiện tại.
  Web `features/plan/server.ts:13-48`, `features/plan/schemas.ts:5-27`, `features/plan/actions.ts:14-41`.
  App `features/plan/api.ts:17-81`, `features/plan/schemas.ts:3-24`.
  Backend `wattprint-fastapi/services/core/app/modules/insight/routes/plans.py:33-59,87-108`.
- **Toán tạo kế hoạch.** Cùng tính kWh tải nền theo W × 24 × ngày còn lại / 1.000 và dùng median của 7
  ngày trọn có tải nền. Cùng tính tiền biên trên tổng kWh đã chọn, dải gợi ý từ sai số và ngưỡng
  phát hiện `2σ/√n`. Web `features/energy/days.ts:18-28`, `features/plan/math.ts:12-79`,
  `features/plan/components/plan-builder.tsx:73-132`. App `features/stats/days.ts:32-40`,
  `features/plan/math.ts:12-71`, `screens/plan/new.tsx:226-255,291-315`.
- **Verdict và ngày dừng.** Cùng cộng `expected - actual`, áp dải ±2σ√n, phân tuần 7 ngày và đổi giờ dừng
  sang ngày Việt Nam. App đã tính đúng ngày dừng trong hàm thuần. MON-12 ghi phần chưa nối vào giao diện.
  Web `features/plan/math.ts:81-92,111-131`. App `features/plan/math.ts:74-85,98-116`.
- **Trạng thái và làm mới.** Không có phân trang ở API tiền/kế hoạch. Các query đã đọc không đặt polling/SSE.
  Web dùng `Suspense` và dữ liệu mới theo request. Expo dùng tải, lỗi, offline và mẫu có nhãn ở các màn chính,
  invalidate sau POST/DELETE và reset query khi chuyển nhà qua hook chuyển nhà. Web
  `features/billing/queries.ts:15-62`, `features/plan/queries.ts:10-52`, `features/plan/actions.ts:28-41`.
  App `screens/money/bills.tsx:32-66`, `screens/plan/index.tsx:62-77,117-122`,
  `features/plan/hooks/use-plan-mutations.ts:6-34`, `features/household/hooks/use-set-active-home.ts:6-13`.

## Hạn chế

- Cả hai FE dùng cùng `billFor` nên lỗi làm tròn chung không tính vào chênh lệch Expo–web.
  FE làm tròn một lần sau VAT. Backend làm tròn tiền từng bậc, rồi làm tròn VAT, và phân bổ ngày/kWh
  theo từng biểu giá khi đổi giữa kỳ. Ví dụ 0,201 kWh ở bậc 2.002 đ/kWh, VAT 8%, cho 435 đ theo FE
  và 434 đ theo phép tính backend. Với kỳ đổi giá, nên dùng phép định giá của backend cho mục tiêu
  kế hoạch. Web `features/plan/math.ts:12-19`, App `features/plan/math.ts:12-19`,
  backend `wattprint-fastapi/services/core/app/modules/billing/services/bill.py:21-22,34-49,70-102,365-367`.
- Chưa chắc các response ngoài hợp đồng hiện hành xuất hiện trên môi trường chạy. Web chấp nhận mọi 404
  ở GET billing, còn app chỉ hạ các mã đã biết thành trạng thái thiếu dữ liệu. DTO app giới hạn bậc 1–6,
  bỏ khóa dự báo thiết bị lạ và bắt buộc thêm `created_at` trong plan. Backend hiện có `created_at`.
  Web `features/billing/queries.ts:19-62`, `features/billing/schemas.ts:6-31,157-179`,
  `features/plan/schemas.ts:34-56`. App `features/billing/api.ts:21-42`,
  `features/billing/schemas.ts:27-52,383-412`, `features/plan/schemas.ts:34-46`,
  backend `wattprint-fastapi/services/core/app/modules/insight/schemas/schema_plan.py:62`.

## Checklist

- Đối chiếu nguồn dữ liệu, toán giá/kỳ, trạng thái và quyền, hành động ghi, cache và định dạng vi/en.
- Chạy 8 kiểm tra nhẹ từ mã bằng Node cho tỷ lệ tiền/kWh, khoảng ngày bắt đầu, kỳ UTC+7, giao điểm
  nội suy, mẫu số 0, định dạng đồng, làm tròn chung và phép cộng tiền phòng.
- Chưa chạy thiết bị, gọi API đang hoạt động hoặc chạy build/test toàn repo.

## Anti-patterns

- Cộng chi phí và dự báo khi hai giá trị bắt đầu ở hai mốc kỳ khác nhau.
- Dùng bậc sắp vượt làm bậc kết thúc hoặc dùng tiến độ kWh để thay cho tiến độ tiền.

## Nguồn

- Các dẫn chiếu Web và App ở từng dòng phát hiện. Hợp đồng quyền và định giá đối chiếu với mã backend ở trên.
