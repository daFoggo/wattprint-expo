# Audit logic FE Đang dùng, Nhà và Thời tiết

12/12/2026. Expo `21a00b7`, Next.js `e1797f9`, FastAPI `a8c2200`.
Đọc tĩnh mã và test hiện có theo [brief chung](brief-common.md) và [brief vùng](brief-energy.md).
Web tính từ thư mục dashboard. Đường dẫn bắt đầu bằng `packages/` tính từ gốc Next.js.
App tính từ gốc Expo. Dẫn chứng FastAPI tính từ gốc FastAPI.

**6 MUST · 12 SHOULD · 2 MINOR**

## MUST

### ENR-01 · Cơ cấu thiết bị gắn nhãn sai ngày cho thành viên daily

- Web dùng `today_kwh` cho «Hôm nay», kể cả ở chế độ daily. App cũng dùng `todayKwh`
  nhưng đổi nhãn thành «Hôm qua». Máy chủ vẫn trả kWh hôm nay cho thiết bị ở chế độ daily.
  Web `features/energy/components/device-mix.tsx:19`. App `src/screens/now/device-mix.tsx:70`,
  `src/screens/now/device-mix.tsx:131`. FastAPI `services/core/app/modules/energy/routes/devices.py:30`.
- Đề xuất dùng nhãn và kỳ của web. Nếu sản phẩm chọn hôm qua, lấy đúng ngày trong dãy `week_kwh`
  và kiểm thử hai ngày có mức dùng khác nhau.

### ENR-02 · Tiền hôm qua của daily có thể dùng sai biểu giá hoặc sai kỳ

- Web hiện kWh và tiền hôm nay theo `today_kwh` và `today_amount` của hóa đơn. App daily tắt
  overview, lấy bucket hôm qua rồi tính chênh bậc bằng biểu giá và VAT hiện tại. Nếu biểu giá/VAT
  đổi giữa hôm qua và hôm nay, số tiền có thể lệch. App suy ngày của bucket từ lúc query cập nhật,
  nên phản hồi qua nửa đêm có thể bị gán sang ngày khác. Web `features/billing/components/bill-summary.tsx:173`.
  App `src/features/energy/api.ts:50`, `src/screens/now/index.tsx:54`,
  `src/screens/now/index.tsx:107`. FastAPI `services/core/app/modules/billing/services/bill.py:367`.
- Đề xuất theo nguồn tiền của web. Nếu giữ tiền hôm qua, dùng ngày đi kèm bucket và số tiền
  do backend tính theo biểu giá đúng ngày. Khi thiếu số tiền, hiển thị kWh.

### ENR-03 · Ngưỡng mặc định khi thiếu lịch sử dùng trung bình bucket

- Web đưa `overview.live.watts` vào `powerNow` và đưa chuỗi `avg_w` vào lịch sử.
  App đặt `powerNow` bằng `points.at(-1)?.watts` từ chuỗi 24 giờ. Bucket cuối có thể
  thuộc một khoảng cũ hoặc có trung bình khác số đo cuối. Cả hai dùng giá trị này làm
  ngưỡng mặc định nếu lịch sử có dưới 2 điểm.
  Web `features/energy/queries.ts:107`,
  `app/[locale]/(dashboard)/(pages)/dashboard/alerts/page.tsx:65`, `features/insight/templates.ts:20`.
  App `src/features/stats/api.ts:90`, `src/screens/alerts/add-watch-sheet.tsx:85`,
  `src/features/alerts/templates.ts:19`.
- Đề xuất lấy `overview.live` cho công suất hiện tại và giữ `avg_w` cho lịch sử.
  Kiểm thử trường hợp hai giá trị khác nhau và trường hợp thiếu mẫu cuối.

### ENR-04 · Biểu đồ công suất thu ngắn các khoảng mất số đo

- Web đặt điểm theo timestamp. App truyền mảng W vào biểu đồ dùng chỉ số làm trục X.
  Hai cặp mẫu cách nhau 15 phút và 6 giờ có cùng độ rộng nếu chúng liền nhau trong mảng.
  Web `features/energy/components/power-chart.tsx:69`,
  `packages/ui/src/components/hairline/trend-chart.tsx:357`. App `src/screens/stats/index.tsx:107`,
  `src/components/line-chart.tsx:135`. FastAPI `services/core/app/modules/energy/services/meter.py:187`.
- Đề xuất vẽ theo timestamp hoặc điền bucket thiếu bằng `null` theo đúng độ phân giải.
  Dùng chung các mốc thời gian cho đường đo, đường P50 và dải P10–P90.

### ENR-05 · Sửa số người ghi một giá trị đại diện

- Web lưu số nguyên chính xác 1–30 và cho xóa về `null`. App dùng các nhóm 1–2, 3–4,
  5+ và ghi 2, 4, 5 khi đổi nhóm. Chủ nhà chọn nhóm 3–4 có thể ghi 4 dù nhà có 3 người.
  App giữ nguyên giá trị cũ khi vẫn chọn nhóm cũ, nên không thể đổi từ 4 về 3.
  Web `features/home/components/home-settings.tsx:82`, `features/home/schemas.ts:50`.
  App `src/screens/settings/home-edit-sheet.tsx:37`, `src/screens/settings/home-edit-sheet.tsx:79`.
- Đề xuất cho nhập và xóa số người bằng schema chung. Có thể dùng các nhóm làm nhãn tóm tắt.

### ENR-06 · Hạ quyền thành viên có thể làm mất dữ liệu mà chủ nhà không biết

- Web báo việc đổi sang theo ngày sẽ xóa trò chuyện và cảnh báo chi tiết của thành viên.
  App gửi PATCH ngay khi chạm «Chỉ theo ngày». Phần mô tả vi/en chỉ nói về quyền xem tổng ngày.
  Web `features/privacy/components/members.tsx:196`, `messages/en/privacy.json:117`.
  App `src/screens/settings/home.tsx:147`, `src/screens/settings/home.tsx:392`,
  `src/i18n/locales/areas/home.vi.json:25`. FastAPI `services/account/account_service/services/members.py:146`.
- Đề xuất báo các loại dữ liệu sẽ bị xóa trước khi gọi PATCH và xác nhận riêng khi chuyển `full → daily`.

## SHOULD

### ENR-07 · Cơ cấu thiết bị khác kỳ mở đầu, cách gom và thứ tự

- Web mở 7 ngày, làm tròn từng ngày đến 2 chữ số rồi cộng, xếp cả `other` và giữ 5 mục đầu
  trước khi gom phần còn lại. App mở hôm nay, cộng ngày thô, giữ 3 thiết bị đứng đầu và luôn
  dồn `other` vào «Còn lại». Mục thứ 4 vẫn có tên nếu đứng riêng và không có `other`.
  Web `features/energy/components/device-mix.tsx:17`, `features/energy/components/device-mix.tsx:43`,
  `features/energy/queries.ts:228`. App `src/screens/now/device-mix.tsx:17`,
  `src/screens/now/device-mix.tsx:58`, `src/screens/now/device-mix.tsx:70`,
  `src/features/devices/schemas.ts:165`.
- Đề xuất dùng chung hàm chọn kỳ, tính kWh, xếp hạng và gom mục. Kiểm thử `other` đứng đầu,
  đúng một mục dư và ngày gần 0 kWh.

### ENR-08 · Thiếu độ tin cậy của cơ cấu và từng thiết bị

- Web tính phần điện chưa gán từ `other`. Ngưỡng dưới 20% là cao, dưới 40% là vừa, còn lại
  là thấp. Web còn hiện phần trăm chưa gán và dấu `estimate.level` cho từng thiết bị.
  App có dữ liệu độ tin cậy từng thiết bị nhưng thẻ cơ cấu chỉ báo «phần lớn chưa rõ»
  khi `other` từ 50% trở lên hoặc không có mục có tên.
  Web `features/energy/confidence.ts:3`, `features/energy/components/device-mix.tsx:43`,
  `features/energy/components/device-mix.tsx:75`. App `src/features/devices/schemas.ts:177`,
  `src/screens/now/device-mix.tsx:70`, `src/screens/now/device-mix.tsx:98`.
- Đề xuất dùng chung `otherShare` và `mixConfidence`. Hiện cả dấu của thiết bị và giải thích
  tỷ lệ chưa gán. Test đúng ngưỡng 20% và 40%.

### ENR-09 · So với thường lệ có ngưỡng và trạng thái lỗi khác

- Web lấy `/expected` từ nửa đêm Việt Nam đến thời điểm đọc. Nếu lệch dưới 5%, web báo
  «như thường lệ». Nếu lệch nhiều hơn, web hiển thị cả ước tính tiền, và bỏ so sánh khi gặp
  4xx dự kiến. App hỏi đến `now + 1h`, lọc lại về trước `now`, hiển thị mọi mức lệch bằng
  phần trăm có dấu. App ẩn lỗi HTTP 5xx của model nhưng các lỗi khác có thể lên banner chính.
  Web `features/energy/queries.ts:165`, `features/billing/components/bill-summary.tsx:108`,
  `features/billing/components/bill-summary.tsx:192`,
  `app/[locale]/(dashboard)/(pages)/dashboard/page.tsx:75`, `lib/errors.ts:17`.
  App `src/features/energy/api.ts:29`, `src/screens/now/index.tsx:61`,
  `src/screens/now/index.tsx:170`.
- Đề xuất dùng chung cửa sổ `/expected`, hàm tính và quy tắc hiển thị. Quy định trạng thái
  riêng cho lỗi model để dữ liệu điện và tiền vẫn đọc được.

### ENR-10 · Nhật ký chỉ giữ hôm nay thay vì 24 giờ

- Web dùng các phiên trong 24 giờ từ API, theo thứ tự thời gian trên timeline, và hiện khi
  có mẫu công tơ mới nhất. App lọc `end ?? start` từ nửa đêm Việt Nam, xếp mới nhất trước,
  và hiện danh sách khi query có dữ liệu. Rạng sáng, phiên tối hôm trước có thể mất khỏi App.
  Web `features/energy/queries.ts:276`, `features/energy/components/device-timeline.tsx:30`,
  `app/[locale]/(dashboard)/(pages)/dashboard/page.tsx:114`.
  App `src/features/energy/api.ts:66`, `src/screens/now/activity-list.tsx:24`,
  `src/screens/now/index.tsx:224`. FastAPI `services/core/app/modules/energy/services/devices.py:275`.
- Đề xuất giữ dữ liệu 24 giờ và ghi rõ cửa sổ. Có thể giữ thứ tự mới nhất trước trong danh sách mobile.

### ENR-11 · Biểu đồ mở 24 giờ dù khoảng dài hơn có dữ liệu

- Web tải 1, 7, 30 và 90 ngày đồng thời rồi chọn cửa sổ đầu tiên có mẫu.
  App luôn mở `day`, chỉ gọi cửa sổ đang chọn và giữ dữ liệu cũ khi chờ cửa sổ mới.
  Hàm `startRange` có test bên App nhưng màn Thống kê dùng giá trị cứng.
  Web `features/energy/queries.ts:118`, `features/energy/components/power-chart.tsx:48`,
  `features/energy/power.ts:4`. App `src/screens/stats/index.tsx:190`,
  `src/features/stats/queries.ts:14`, `src/features/stats/expected.ts:21`.
- Đề xuất dùng `startRange` tại màn và tìm khoảng có mẫu khi mở lần đầu. Tôn trọng lựa chọn
  sau đó của người dùng.

### ENR-12 · Dự báo thời tiết cắt 12 giờ và mất nguồn số liệu

- Web dùng cả 24 giờ để chọn mốc dễ mưa nhất. Chi tiết còn có nhiệt độ cảm nhận, biên nhiệt,
  độ ẩm, gió, địa điểm, nguồn OpenWeather/ERA5 và giờ quan trắc. App cắt 12 giờ trước khi
  chọn mốc mưa và bỏ các trường này trong phép biến đổi. Web ép đồng hồ 24 giờ ở cả hai
  ngôn ngữ, App để locale chọn chu kỳ giờ.
  Web `features/weather/components/weather-card.tsx:43`, `features/weather/components/weather-card.tsx:95`,
  `features/weather/components/weather-card.tsx:175`, `features/weather/components/weather-card.tsx:215`,
  `features/weather/components/weather-card.tsx:245`. App `src/features/weather/schemas.ts:19`,
  `src/screens/now/weather-pill.tsx:42`.
- Đề xuất giữ đủ 24 giờ và dùng cùng phép chọn mốc mưa với cùng định dạng giờ Việt Nam.
  Hiện nguồn và thời điểm quan trắc để nhận biết dữ liệu demo.

### ENR-13 · Thiếu lối đặt tỉnh cho thời tiết và làm mới sau khi đổi tỉnh

- Web phân biệt thiếu tỉnh với thiếu nhà, hiện lối vào Cài đặt khi thiếu tỉnh và
  đọc lại sau khi lưu. App biến thiếu tỉnh thành `null`, ẩn thẻ, và sau PATCH chỉ invalidate
  query Nhà. Khóa thời tiết vẫn là nhà + ngôn ngữ, stale 5 phút, nên có thể còn trống
  hoặc hiện kết quả tỉnh cũ đến lần refetch.
  Web `features/weather/queries.ts:20`, `app/[locale]/(dashboard)/(pages)/dashboard/page.tsx:137`,
  `features/home/actions.ts:41`. App `src/features/weather/api.ts:6`,
  `src/screens/now/index.tsx:137`, `src/features/weather/queries.ts:5`,
  `src/features/household/hooks/use-household-actions.ts:14`.
- Đề xuất giữ trạng thái thiếu tỉnh, dẫn vào màn Nhà và invalidate weather của nhà sau PATCH tỉnh.

### ENR-14 · Tài khoản thường đang xem demo không có chỗ nhập mã trong App

- Web mở form nhập mã cho viewer trong Cài đặt Nhà. Backend cho phép tài khoản thường
  chuyển từ viewer sang member khi dùng mã hợp lệ. App chỉ gọi hook nhập mã trong NoHome,
  còn layout vào NoHome khi nhà là `null`. Màn Nhà của viewer hiện banner đọc-only.
  Web `app/[locale]/(dashboard)/(pages)/dashboard/settings/page.tsx:36`.
  App `src/app/(app)/_layout.tsx:11`, `src/screens/no-home/index.tsx:24`,
  `src/screens/settings/home.tsx:221`. FastAPI `services/account/account_service/services/members.py:57`,
  `services/account/account_service/services/members.py:99`.
- Đề xuất dùng lại form và mutation nhập mã từ màn Nhà cho viewer. Giữ thông báo riêng
  khi tài khoản khách không được tham gia.

### ENR-15 · Chủ nhà không sửa được diện tích trên App

- Web cho ghi/xóa diện tích, validate 1–10.000 m² ở Server Action và trả lỗi riêng cho tỉnh
  không hợp lệ. App có schema profile với hai chữ số thập phân nhưng sheet không có trường diện
  tích, patch qua API dựa trên TypeScript và kiểm tra tên ở UI. Lỗi `unknown_province` đi vào
  thông báo chung của App.
  Web `features/home/components/home-settings.tsx:75`, `features/home/schemas.ts:43`,
  `features/home/actions.ts:36`. App `src/features/household/schemas.ts:3`,
  `src/screens/settings/home-edit-sheet.tsx:68`, `src/features/household/api.ts:37`,
  `src/features/household/hooks/use-home-error.ts:6`.
- Đề xuất thêm trường diện tích, validate payload với giới hạn API và ánh xạ lỗi tỉnh riêng.

### ENR-16 · Chi phí theo phòng trên App chờ cả dữ liệu dự báo

- Web dựng chi phí từ thiết bị và hóa đơn, rồi stream chi tiết dự báo theo thiết bị riêng.
  App yêu cầu query dự báo có dữ liệu trước khi render bất kỳ chi phí nào. Lỗi dự báo lúc mở
  lần đầu chặn cả số chi phí thực tế dù hai nguồn cần cho chi phí đã tải xong.
  Web `app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:85`,
  `app/[locale]/(dashboard)/(pages)/dashboard/statistics/page.tsx:105`,
  `features/energy/components/room-spending.tsx:151`. App `src/screens/stats/rooms.tsx:177`,
  `src/screens/stats/rooms.tsx:205`, `src/features/stats/rooms.ts:78`.
- Đề xuất dựng chi phí ngay khi đủ thiết bị và hóa đơn. Bổ sung số dự báo khi nguồn riêng có dữ liệu.

### ENR-17 · Cache Nhà có thể lưu quyền cũ và cache theo ngày thiếu khóa ngày

- Web đọc nhà theo request và dùng đồng hồ request để xác định ngày và quyền chi tiết.
  App giữ nhà tươi 5 phút, các khóa overview/usual/yesterday không chứa ngày, và mặc định
  stale 30 giây. Tab mở qua 0 giờ Việt Nam không có trigger riêng để lấy ngày mới.
  Nếu quyền đổi từ thiết bị khác, UI có thể vẫn chọn nhánh theo quyền cũ cho tới lần refetch nhà.
  Web `features/home/queries.ts:11`, `features/energy/queries.ts:47`.
  App `src/features/household/queries.ts:12`, `src/features/energy/queries.ts:5`,
  `src/lib/query-client.ts:8`, `src/hooks/use-app-state-focus.ts:5`,
  `src/screens/now/index.tsx:47`.
- Đề xuất làm mới khi đổi ngày Việt Nam, làm mới quyền khi vào lại màn và bỏ số liệu chi tiết đã cache
  khi biết quyền bị hạ. Đọc tĩnh chưa xác nhận thời gian giữ dữ liệu khi chạy trên thiết bị.

### ENR-18 · Danh sách và chi tiết thiết bị khác chỉ số tiền và thứ tự

- Web mặc định xếp mọi dòng theo tiền tháng và cho sắp theo cột. Chi tiết có ước tính tiền cả năm
  từ kWh tháng chia số ngày đã trôi qua theo lịch Việt Nam, nhân 365 và giá kỳ hiện tại.
  App đẩy `other` xuống cuối, xếp phần còn lại theo kWh và tên. Chi tiết chỉ hiện tiền tháng.
  Web `features/energy/components/device-list.tsx:115`, `features/energy/queries.ts:238`,
  `features/energy/queries.ts:260`, `features/energy/components/device-stats.tsx:49`.
  App `src/features/devices/pricing.ts:10`, `src/screens/devices/index.tsx:63`,
  `src/screens/devices/detail.tsx:162`.
- Đề xuất thống nhất thứ tự mặc định và dùng chung hàm dự tính năm nếu cần giữ chỉ số đó trên App.

## MINOR

### ENR-19 · Thông tin dùng mã mời thiếu thời hạn trên App

- Web nói mã dùng một lần, cho một người và có hạn 7 ngày. App nhận `expires_at` nhưng chỉ
  giữ mã để chia sẻ. Gợi ý vi/en không nói thời hạn hay số lượt dùng.
  Web `features/privacy/components/members.tsx:98`, `messages/vi/privacy.json:99`.
  App `src/features/household/schemas.ts:87`, `src/screens/settings/home.tsx:125`,
  `src/i18n/locales/areas/home.vi.json:13`.
- Đề xuất hiện hạn từ `expires_at` và ghi rõ mã dùng một lần.

### ENR-20 · Chủ nhà tìm được email thành viên, nhưng hàng kết quả không hiện email

- Web hiển thị tên và email nếu có và khác tên. App tìm theo cả hai nhưng hàng chỉ hiển thị
  tên, vai trò và dấu «Bạn». Chủ nhà khó phân biệt hai người trùng tên.
  Web `features/privacy/components/members.tsx:52`, `features/privacy/components/members.tsx:136`.
  App `src/features/household/members.ts:6`, `src/screens/settings/home.tsx:324`.
- Đề xuất hiển thị email khi API trả về và email khác tên.

## Các phần đã khớp

- Ngày Việt Nam cắt ở 17:00 UTC, gán nhãn theo ngày Việt Nam. Web `lib/time.ts:4`,
  `features/energy/days.ts:30`. App `src/lib/format.ts:33`, `src/features/stats/days.ts:6`.
- Tổng 90 ngày đọc `/energy/series` từ đầu ngày cách 89 ngày với `max_points=90`.
  Cả hai quy đổi Wh sang kWh, điền ngày trống từ mẫu đầu và dùng overview cho ngày đang chạy ở nhánh daily.
  Web `features/energy/queries.ts:75`. App `src/features/stats/api.ts:106`, `src/features/stats/days.ts:101`.
- So sánh các nhóm ngày đủ cặp, lùi một tháng có chặn ngày cuối tháng, xu hướng 30 ngày bỏ hôm nay
  và trung vị 7 ngày cho công suất nền. Web `features/energy/days.ts:5`,
  `features/energy/days.ts:52`, `features/energy/components/daily-trend.tsx:20`,
  `features/energy/components/cycle-compare.tsx:1`. App `src/features/stats/days.ts:20`,
  `src/features/stats/days.ts:71`, `src/features/stats/days.ts:144`, `src/features/stats/days.ts:176`.
- Cửa sổ công suất dùng 96/168/120/90 điểm và `avg_w`, cùng cờ giảm độ phân giải ở khoảng ngày.
  Đường P50 lấy kWh của giờ × 1.000, thiếu giờ nào trong chuỗi thì bỏ đường.
  Web `features/energy/queries.ts:118`, `features/energy/expected.ts:5`.
  App `src/features/stats/api.ts:66`, `src/features/stats/expected.ts:6`, `src/features/stats/expected.ts:30`.
- Công thức mức dùng đến hiện tại cộng kWh thực và P50 trên cùng giờ có số đo. Web
  `features/energy/expected.ts:20`. App `src/features/energy/api.ts:39`, `src/features/stats/expected.ts:66`.
- Chi phí thiết bị theo tháng dùng giá VAT của hóa đơn hiện tại trên chính kWh của kỳ,
  fallback 2.700 VND/kWh. Nhóm phòng loại mục giá ≤ 0, nhóm theo phòng hoặc id, xếp tiền giảm dần.
  Web `lib/price.ts:8`, `features/energy/queries.ts:176`, `features/energy/rooms.ts:10`.
  App `src/lib/pricing.ts:3`, `src/features/stats/rooms.ts:30`, `src/features/stats/rooms.ts:78`.
- Danh sách và chi tiết thiết bị dùng `/energy/devices` và `/energy/devices/{id}` không phân trang.
  Hai bên định dạng W/kWh theo locale và ẩn công suất/lịch chạy chi tiết theo quyền daily.
  Web `features/energy/server.ts:44`, `features/energy/components/device-list.tsx:35`,
  `app/[locale]/(dashboard)/(pages)/dashboard/devices/[id]/page.tsx:152`.
  App `src/features/devices/api.ts:14`, `src/screens/devices/device-list.tsx:31`,
  `src/screens/now/index.tsx:51`, `src/lib/format.ts:1`.
- Tiền hôm nay nhánh full lấy `today_amount` khi có hóa đơn và định dạng VND theo locale.
  Web `features/billing/components/bill-summary.tsx:173`. App `src/screens/now/index.tsx:124`,
  `src/screens/now/index.tsx:159`, `src/lib/format.ts:10`.
- Nhà hiện tại và danh mục tỉnh dùng cùng GET, và 404 `home_not_found` dẫn vào luồng chưa có nhà.
  Web `features/home/server.ts:19`, `features/home/server.ts:56`, `features/home/queries.ts:11`.
  App `src/features/household/api.ts:29`, `src/features/household/api.ts:46`,
  `src/app/(app)/_layout.tsx:15`.
- Nhập mã trim, chặn rỗng và quá 32 ký tự, POST `{ code }` cùng endpoint, các lỗi mã
  nghiệp vụ chính có bản dịch. Web `features/home/actions.ts:61`, `features/home/server.ts:48`.
  App `src/screens/no-home/index.tsx:44`, `src/features/household/api.ts:53`,
  `src/features/household/hooks/use-home-error.ts:6`.
- Join đã ghi nhưng đọc nhà lỗi `energy_unavailable`/`energy_timeout` được coi là thành công.
  Web refresh/redirect và App reset query rồi đi về Đang dùng. Hai bên có test hồi quy.
  Web `features/home/actions.ts:70`, `features/home/__tests__/actions.test.ts:111`.
  App `src/features/household/hooks/use-accept-invite.ts:13`, `src/screens/no-home/index.tsx:39`,
  `src/features/household/hooks/household-mutations.test.tsx:47`.
- Vai trò và payload quản lý thành viên khớp. Owner mời, đổi `full|daily` và gỡ thành viên.
  Member có thể rời nhà. Viewer không thấy danh sách ở màn Nhà. Cả hai tìm theo tên/email từ 8 người.
  Web `features/privacy/server.ts:54`, `features/privacy/components/members.tsx:29`,
  `app/[locale]/(dashboard)/(pages)/dashboard/settings/page.tsx:36`.
  App `src/features/household/api.ts:77`, `src/features/household/members.ts:3`,
  `src/screens/settings/home.tsx:115`, `src/screens/settings/home.tsx:324`,
  `src/screens/settings/home.tsx:351`.
- Thời tiết dùng `/energy/weather?lang=vi|en`, cùng nhóm mã trời, nhiệt độ °C và giờ Việt Nam.
  Lỗi dịch vụ thời tiết không chặn dữ liệu năng lượng ở màn chính.
  Web `features/weather/server.ts:7`, `features/weather/components/weather-card.tsx:43`,
  `features/weather/components/weather-card.tsx:78`,
  `app/[locale]/(dashboard)/(pages)/dashboard/page.tsx:157`.
  App `src/features/weather/api.ts:6`, `src/features/weather/mood.ts:4`,
  `src/screens/now/index.tsx:60`, `src/screens/now/index.tsx:137`,
  `src/screens/now/weather-pill.tsx:42`.

## Checklist

- Đã đối chiếu endpoint, tham số, biến đổi, nhánh lỗi/rỗng/loading/offline, quyền,
  mutation và làm mới dữ liệu của các luồng trên. App có trạng thái offline riêng và kéo để làm mới.
  Web đọc theo request, App dùng TanStack Query với stale 30 giây mặc định. Danh mục tỉnh web
  dùng cache theo ngày và App đặt `Infinity`. Các luồng năng lượng/thời tiết đã đọc không thấy
  FE polling hay SSE. Web `features/home/queries.ts:39`, `features/energy/queries.ts:39`.
  App `src/features/household/queries.ts:32`, `src/lib/query-client.ts:8`, `src/screens/now/index.tsx:65`.
- Chưa thấy thao tác tự tạo nhà xuất hiện ở hai luồng onboarding hiện tại. Các màn cho nhập mã
  hoặc xem demo. Web `app/[locale]/(dashboard)/_components/no-home.tsx:13`.
  App `src/screens/no-home/index.tsx:98`.
- Chưa chắc các nhánh lỗi từng phần và chuyển quyền xuất hiện ra sao với dữ liệu phiên đang mở lâu.
  Kiểm tra này dùng mã nguồn và test đã đọc. Chưa chạy build, bộ test hoặc thiết bị thật.

## Anti-patterns

- Dùng thời điểm cập nhật query thay cho ngày của bucket. `src/screens/now/index.tsx:108`.
- Dùng điểm trung bình cuối của biểu đồ để điền công suất hiện tại. `src/screens/alerts/add-watch-sheet.tsx:101`.

## Sources

- [Brief chung](brief-common.md) và [brief Đang dùng, Nhà, Thời tiết](brief-energy.md).
- Dẫn chứng theo file và dòng nằm cạnh từng phát hiện và từng phần đã khớp.
