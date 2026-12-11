# UX: thiết kế màn cho app điện thoại (2026-12-11)

Phủ mọi dòng ở `spec.md` §4 và §4b. Nguồn: `docs/design-system/` (DESIGN.md, `index.html`, `gallery.html`), code
`src/` hiện tại, web `apps/dashboard`, ảnh tham khảo `wattprint-fastapi/docs/references/sense/frames/`. Màn đã có mock
trong `index.html` thì theo mock, trừ chỗ ghi ở §2.

## 1. Quy tắc chung

| Quy tắc | Áp dụng |
| --- | --- |
| Một màn một câu hỏi, một hình chính | Số lớn (`number-xl`) đứng trên hình. Phần còn lại là danh sách hàng hoặc đẩy sang màn con, sheet |
| Ít chữ | Tiêu đề 1 đến 3 từ. Phụ đề tối đa một dòng. Không đoạn giải thích trên màn số liệu; lý do để trong sheet "Cách tính" |
| Vùng chạm 48 dp | `ListRow` 56 dp, `RoundIconButton` 48 dp, nút `sm` 40 dp cộng `hitSlop`, chip 36 dp cộng `hitSlop` |
| Màu | Chỉ đọc role (`card`, `primary-strong`, `warning`, `destructive`, `chart-1..4`), không đọc bước palette. Sáng và tối dùng cùng tên role, nên mọi màn đổi theme không cần code riêng |
| Ước tính | Có "~" trước số và nét đứt trên chart |
| Chọn một trong nhiều | Segmented nếu ít hơn 5 lựa chọn, sheet với `RadioRow` nếu nhiều hơn. Không dropdown |
| Xác nhận | `ConfirmDialog` chỉ cho việc không hoàn tác được. Lựa chọn ngắn dùng `Actionsheet` |
| Kéo để tải lại | Mọi màn tab và mọi danh sách dùng `RefreshControl` của React Native, gọi `refetch` các query của màn. Wappi và sheet thì không |
| Vuốt ngang | Không dùng. Thao tác trên hàng đi qua chạm hoặc sheet, để TalkBack đọc được và người dùng thấy được |
| Rung | Không dùng. App chưa có `expo-haptics` và plan chỉ cho thêm `expo-audio` |
| Nút Primary | Tối đa một nút mỗi màn. Nút xoá đứng cuối và luôn hỏi lại |

### Trạng thái dùng chung

Mọi màn có dữ liệu theo bảng này. Bảng từng màn ở §5 chỉ ghi phần khác.

| Trạng thái | Cách hiện | Component |
| --- | --- | --- |
| Đang tải lần đầu | Toàn màn | `LoadingState` |
| Đang tải một khối, phần khác đã có | Khối đó thu nhỏ | `LoadingState className="flex-none p-2"` |
| Trống | Một icon, một câu, một nút | `EmptyState` + `Button` |
| Lỗi, chưa có cache | Câu lỗi và nút "Thử lại" | `ErrorState` |
| Lỗi, có cache | Giữ số cũ, dải đỏ trên cùng | `Banner tone="error"` |
| Ngoại tuyến, chưa có cache | Toàn màn | `OfflineState` |
| Ngoại tuyến, có cache | Giữ số cũ, "Ngoại tuyến · số lúc 10:42" | `Banner tone="info"` |
| Kéo tải lại thất bại | Giữ số cũ | `showSnackbar("Chưa tải lại được")` |
| `detail: 'daily'` | Ẩn mọi số W, chấm "đang bật", dòng thời gian, lượt chạy, công suất 24 giờ. Câu phụ "Nhà này chỉ chia sẻ số theo ngày" một lần trên màn bị ẩn nhiều nhất | |
| Khách nhà mẫu (`home_read_only`) | Ẩn thao tác backend chặn: đã xem và phản hồi cảnh báo, tạo và huỷ cảnh báo, sửa nhà, xoá lịch sử. Vẫn tạo, dừng kế hoạch và dùng Wappi | |

## 2. Quyết định khác mock

| Quyết định | Lý do |
| --- | --- |
| Chuông ở header mở hộp thông báo, không mở Cảnh báo như mock `#s-alerts` | Hộp thông báo chứa cả tóm tắt tuần và sắp sang bậc, không phải cảnh báo. Một icon cho hai danh sách khác nhau làm người dùng lẫn |
| Cảnh báo dùng icon `emergency_home`, vào từ tab Đang dùng, chi tiết thiết bị và thông báo | Icon chuông chỉ dành cho thông báo. Cảnh báo là chuyện của nhà nên nằm trong nội dung nhà |
| Hero tab Đang dùng là tiền hôm nay như mock `#s-now`, không phải dự báo kỳ và bậc giá như code hiện tại | Dự báo và bậc giá đã có ở tab Tiền điện. Giữ ở hai nơi thì tab Đang dùng không trả lời được "hôm nay thế nào" |
| `ActionCard` (gợi ý kế hoạch) rời tab Đang dùng sang thẻ dự kiến ở tab Tiền điện | Kế hoạch sinh ra từ dự báo cuối kỳ. Tab Đang dùng giữ một hình. Sửa 2026-12-11: chủ project thấy kế hoạch khó tìm, nên Đang dùng có lại thẻ `PlanCard` (một dòng và thanh tiến độ, không phải hình thứ hai), xem `docs/work/2026-12-11-plan-entry/spec.md` |
| Chi tiết thiết bị bỏ nút thiết bị trước, sau | `spec.md` §5 |
| Sheet thiết bị bỏ Đổi tên, Gộp, Báo nhận nhầm, Xoá; thay bằng "Báo khi bật", "Báo khi tắt", "Thêm cảnh báo" | API hiện chỉ có sự kiện bật tắt và watch theo thiết bị. Không làm nút không có backend |
| Thêm cảnh báo dùng nút trừ, cộng thay thanh trượt | App chưa có slider. Bước nhảy lấy từ mẫu của web (15 phút, theo đơn vị), không thêm gói |
| Thêm cảnh báo theo hai bước như web: chọn mẫu, rồi đọc lại thành một câu | Sáu mẫu ở templates.ts khác nhau về đơn vị và trường. Mock chỉ vẽ mẫu công suất |
| Cài đặt thông báo giữ 3 công tắc của API (bất thường, sắp sang bậc, tóm tắt tuần), không theo 5 công tắc của mock `#s-notif` | API chỉ có `notify_anomaly`, `notify_tier`, `weekly_summary` (`decisions.md` D2) |
| Công tắc tự cảnh báo chỉ ở Cài đặt thông báo; màn Cảnh báo có một hàng dẫn tới đó | Một công tắc một chỗ, không có hai nơi cùng sửa một giá trị |
| Tab Đang dùng hiện cảnh báo mới nhất và số còn lại, không liệt kê 5 hàng như web | Màn đầu giữ một hình. Bốn cảnh báo còn lại cách một lần chạm |
| Tìm thành viên chỉ hiện khi nhà có hơn 5 người | Nhà ít người đọc hết danh sách trong một màn, ô tìm chỉ thêm chữ |
| Đọc trực tiếp (từng câu khi đang trả lời) là cách nói của chế độ rảnh tay; ở chế độ chữ thì mỗi câu trả lời có nút đọc | Không thêm công tắc thứ hai trên ô soạn. Hai chế độ đủ cho cả bốn khả năng giọng nói ở `spec.md` §4 |

## 3. Bản đồ điều hướng

Năm tab giữ nguyên. Header của 4 tab số liệu: tên nhà bên trái, chuông và avatar bên phải. Tab Wappi có header riêng
như mock `#s-wappi`.

```
src/app/(app)/
  (tabs)/index.tsx          Đang dùng
  (tabs)/money.tsx          Tiền điện
  (tabs)/wappi.tsx          Wappi
  (tabs)/stats.tsx          Thống kê
  (tabs)/devices.tsx        Thiết bị
  notifications.tsx         Thông báo (chuông)                 mới
  alerts.tsx                Cảnh báo                            mới
  money/forecast.tsx        Dự kiến cuối kỳ                     mới
  money/bills.tsx           Các kỳ trước                        mới
  plan/index.tsx            Kế hoạch đang chạy                  mới
  plan/new.tsx              Lập kế hoạch                        mới
  plan/history.tsx          Kế hoạch trước                      mới
  plan/[id].tsx             Một kế hoạch đã xong                mới
  devices/[id]/index.tsx    Chi tiết thiết bị                   mới
  devices/[id]/runs.tsx     Lượt chạy và công suất 24 giờ       mới
  stats/usage.tsx           Theo ngày, tuần, kỳ                 mới
  stats/rooms.tsx           Theo phòng                          mới
  stats/standby.tsx         Điện chờ                            mới
  stats/peers.tsx           Nhà tương tự                        mới
  wappi/voice.tsx           Rảnh tay                            mới
  settings/*.tsx            đã có: index, account, home, notifications, privacy
```

| Từ | Chạm vào | Tới |
| --- | --- | --- |
| Header tab số liệu | Chuông (chấm `primary` khi có tin chưa đọc) | `/notifications` |
| Header tab số liệu | Avatar | `/settings` (đã có) |
| `/notifications` | Bánh răng ở header | `/settings/notifications` |
| `/notifications` | Một tin | Theo `target`: `alerts` tới `/alerts`, `bill` tới `/money`, `plan` tới `/plan`, `stats` tới `/stats`, `null` mở rộng tại chỗ |
| Thông báo trên khay hệ thống | Chạm | Cùng bảng `target` như trên, đánh dấu đã đọc bằng `notification_id` |
| Tab Đang dùng | Hàng "Cảnh báo" hoặc banner cảnh báo | `/alerts` |
| Tab Đang dùng | Thanh cơ cấu, một hàng dòng thời gian | `/devices`, `/devices/[id]` |
| Tab Tiền điện | Thẻ dự kiến, nút kế hoạch, hàng kỳ trước | `/money/forecast`, `/plan/new` hoặc `/plan`, `/money/bills` |
| Tab Thống kê | 4 hàng dưới chart | `/stats/usage`, `/stats/rooms`, `/stats/standby`, `/stats/peers` |
| Tab Thiết bị | Một hàng | `/devices/[id]` |
| `/devices/[id]` | Banner bất thường, hàng "Lượt chạy" | `/alerts`, `/devices/[id]/runs` |
| `/plan` | Icon lịch sử | `/plan/history`, rồi `/plan/[id]` |
| Tab Wappi | Icon tai nghe | `/wappi/voice` |

Cảnh báo và thông báo khác nhau như sau:

| | Cảnh báo | Thông báo |
| --- | --- | --- |
| Là gì | Chuyện máy phát hiện trong nhà, và các mức người dùng đặt | Tin app gửi cho một người: bản sao của email |
| Icon | `emergency_home` | `notifications` (chuông) |
| API | `/insights/alerts`, `/insights/watches` | `/notifications` (`decisions.md` D2) |
| Trạng thái | Mở, đã xem, đã hết; phản hồi "Hữu ích", "Không bất thường" | Đã đọc hay chưa |
| Ai thấy | Mọi thành viên của nhà | Chỉ người nhận |

## 4. Xin quyền thông báo

Không hỏi khi mở app lần đầu hay khi đăng nhập. Chỉ hỏi khi người dùng vừa làm một việc cần thông báo.

| Bước | Hành vi |
| --- | --- |
| Lúc hỏi | Lần đầu gặp một trong ba tình huống: lưu xong cảnh báo đầu tiên; bật một công tắc ở Cài đặt thông báo; bấm "Bật" trên banner của hộp thông báo |
| Sau khi lưu cảnh báo | Sheet nhỏ: tiêu đề "Báo lên máy khi chạm mức?", nút Primary "Bật thông báo", nút ghost "Để sau". Bấm Bật thì mới gọi hộp thoại của Android |
| Bật công tắc | Gọi hộp thoại của Android ngay, vì ý người dùng đã rõ. Từ chối thì công tắc vẫn lưu cho email, snackbar "Máy đang chặn thông báo của app" |
| "Để sau" | Ghi thời điểm vào `usePreferencesStore`. Không hỏi lại bằng sheet trong 30 ngày |
| Android từ chối hai lần | Android không hiện hộp thoại nữa. Mọi nút "Bật" mở trang cài đặt của app (`Linking.openSettings`) |
| Android dưới 13 | Không cần hỏi. Đăng ký thiết bị sau đăng nhập |
| Được cho phép | `PUT /notifications/devices`. Máy đích là Android có Play services nên không có đường dự phòng |
| Đăng xuất, xoá tài khoản | `DELETE /notifications/devices` trước khi xoá token (N4) |
| Khách nhà mẫu | Không hỏi, không đăng ký. Hộp thông báo hiện trạng thái trống riêng |
| Cài đặt thông báo | Thêm hàng đầu "Trên máy này" với giá trị "Đang bật" hoặc "Đang tắt"; chạm khi đang tắt thì đi theo bảng này |

Gói cần thêm: `expo-notifications`, đã ghi ở dòng "Gói mới" của plan.md (GĐ 3b).

## 5. Từng màn

### 5.1 Đang dùng `(tabs)/index.tsx`

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Hôm nay nhà dùng bao nhiêu, có gì lạ không? |
| Hình chính | `StackBar` cơ cấu hôm nay theo thiết bị: 3 thiết bị lớn nhất và "Khác", kèm `Legend` |
| Màn đầu | `Headline` "Hôm nay đã dùng ~47.300 đ". Dòng phụ: chip so với thường lệ ("+12% so với thường lệ", từ `GET /expected`), chip công suất đang dùng "1.240 W", chip thời tiết "31° · nắng". Banner cảnh báo mới nhất nếu có. Hình chính |
| Dưới màn đầu | Hàng "Cảnh báo" với giá trị "2 cần xem" (luôn có, kể cả khi 0). Nhóm "Hôm nay": 5 sự kiện mới nhất của dòng thời gian, nút "Xem cả ngày" mở rộng tại chỗ. Hàng "Đang bật" trong cùng thẻ cơ cấu |
| Sheet | Chạm chip thời tiết: sheet "Thời tiết" với 12 giờ tới (giờ, nhiệt độ, khả năng mưa). Lỗi thời tiết thì ẩn chip như web |
| Thao tác | Kéo tải lại. Chạm đoạn trong thanh hoặc mục chú thích tới thiết bị đó |
| Trống | Nhà mới chưa có số đo: "Chưa có số đo hôm nay" (khoá `now.noReadings` đã có) |
| Daily | Hero là tiền hôm qua ("Hôm qua đã dùng"). Ẩn chip W, dòng thời gian, "Đang bật". Thanh cơ cấu theo kWh như web |
| Khách | Banner cảnh báo không có nút phản hồi |
| Tham gia dở dang | `energy_unavailable`, `energy_timeout`: vào nhà bình thường, `Banner tone="info"` "Số liệu nhà đang được nạp, quay lại sau ít phút" |
| Dùng lại | `AppHeader`, `Headline`, `StackBar`, `Legend`, `Banner`, `ListGroup`, `ListRow`, `DeviceIcon`, `LivePowerCard` (gộp thêm thanh cơ cấu), `Actionsheet`, `SheetHeader` |
| Mới | `BellButton` trong `screens/app-header` (chuông và chấm). Bỏ `TierLadder`, `ActionCard` khỏi màn này |

### 5.2 Thông báo `notifications.tsx`

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | App đã báo tôi những gì? |
| Hình chính | Danh sách tin, nhóm "Hôm nay", "Hôm qua", "Trước đó" (giờ Việt Nam) |
| Màn đầu | `DetailHeader` "Thông báo", bên phải: `done_all` (đọc hết) và bánh răng. Banner quyền nếu máy chưa cho phép: "Bật thông báo để nhận trên máy" và nút "Bật". Danh sách |
| Hàng | Tile icon theo `kind` (sắp sang bậc dùng tone `warning`, còn lại neutral), `title`, `body` một dòng, giờ. Chưa đọc: chữ đậm và chấm `primary` bên phải |
| Thao tác | Chạm: `POST /notifications/{id}/read` rồi đi theo `target`. `done_all`: `POST /notifications/read-all`, snackbar "Đã đọc hết". Kéo tải lại. Tối đa 50 tin nên không phân trang |
| Trống | Icon chuông, "Chưa có thông báo", nút "Cài đặt thông báo" |
| Khách | Trống riêng: "Nhà mẫu không gửi thông báo", không nút, không banner quyền |
| Dùng lại | `DetailHeader`, `RoundIconButton`, `Banner`, `ListGroup`, `ListRow` (`size="tall"`, `trailing` là chấm) |
| Mới | Không |

### 5.3 Cảnh báo alerts.tsx

Theo mock `#s-alerts`.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Nhà có chuyện gì cần xem? |
| Hình chính | Danh sách cảnh báo nhóm theo ngày |
| Màn đầu | `DetailHeader` "Cảnh báo", nút `add` bên phải. `SegmentedControl` "Đã báo" và "Đang theo dõi" |
| Đã báo | Hàng: tile thiết bị (tone `warning` khi `severity` là `warning` hoặc `critical`), câu dựng từ `kind` và `payload` theo chữ web, giờ. Chưa xem: chấm. Cảnh báo mô hình (`usage_anomaly`, `device_anomaly`) thành thẻ có hai nút outline nhỏ "Hữu ích", "Không bất thường"; đã phản hồi thì thay bằng chữ "Đã ghi nhận". `kind` lạ thì bỏ hàng đó |
| Đang theo dõi | Hàng: `label`, câu "Vượt 1.200 W · hằng ngày", trạng thái (`broken` hiện "Không theo dõi được" tone `warning`). Hàng cuối "Tự báo khi bất thường" tới Cài đặt thông báo |
| Sheet | Chạm một watch: sheet chi tiết (giá trị gần nhất, lần chạm gần nhất, hết hạn) và nút destructive "Huỷ cảnh báo" có `ConfirmDialog`. Khi backend trả `403 home_read_only`, snackbar hiện "Nhà này chỉ để xem. Bạn không thể huỷ cảnh báo." |
| Thao tác | Chạm cảnh báo: đánh dấu đã xem, rồi tới thiết bị nếu có, không thì mở rộng hàng. Cuộn tới cuối tải trang sau (tổng từ `X-Total-Count`). Kéo tải lại |
| Trống | Đã báo: "Không có gì cần xem", nút "Đặt cảnh báo". Đang theo dõi: "Chưa có cảnh báo nào", nút "Đặt cảnh báo" và link "Nhờ Wappi" |
| Daily | Như web: bỏ mẫu công suất và mẫu theo thiết bị khỏi sheet thêm |
| Khách | Ẩn `add`, nút phản hồi, nút huỷ. Chạm vẫn mở thiết bị nhưng không đánh dấu đã xem |
| Dùng lại | `DetailHeader`, `SegmentedControl`, `ListGroup`, `ListRow`, `DeviceIcon`, `Button`, `Badge`, `Actionsheet`, `ConfirmDialog` |
| Mới | `Badge` thêm biến thể `success`, `warning` (đang đạt, chưa đạt, không theo dõi được), dùng lại ở Kế hoạch |

### 5.4 Thêm cảnh báo (sheet trong alerts.tsx và `devices/[id]`)

Theo mock `#s-alert-add`, đổi theo §2.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Báo tôi khi nào? |
| Bước 1 | `SheetHeader` "Thêm cảnh báo". Ba nhóm hàng: Tiền điện (một ngày vượt mức, cả kỳ vượt mức), Thiết bị (chạy quá lâu, bật lên, tắt đi), Cả nhà (công suất vượt mức) |
| Bước 2 | `SheetHeader` tên mẫu, nút check bên phải. `SegmentedControl` "Vượt", "Dưới" nếu mẫu có hai chiều. Số lớn ở giữa với hai `RoundIconButton` trừ, cộng. `BarChart` lịch sử với vạch ngưỡng nét đứt; cột vượt vạch tô `warning`. Một câu "30 ngày qua sẽ báo 4 lần" |
| Hàng phụ | "Thiết bị" mở sheet `RadioRow`. "Lặp lại" là `SwitchRow`. "Đến ngày" mở sheet: cuối kỳ (mặc định), 7 ngày, 30 ngày. Mẫu bật và tắt dùng cùng hạn mặc định của máy chủ như công tắc chi tiết thiết bị |
| Từ chi tiết thiết bị | Mở thẳng bước 1 nhóm Thiết bị, thiết bị đã chọn sẵn |
| Lưu | Thành công: đóng sheet, snackbar "Đã đặt cảnh báo", rồi luồng xin quyền ở §4. Lỗi: `Banner tone="error"` trong sheet, mỗi mã lỗi một câu lấy từ chữ web |
| Mới | `NumberStepper` trong `features/alerts/components`. `BarChart` thêm prop `target` (vạch nét đứt, cột vượt tô `warning`), đúng phần `chart-over-target` của gallery |

### 5.5 Tiền điện `(tabs)/money.tsx`

Theo mock `#s-money`.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Kỳ này tốn bao nhiêu và có sang bậc cao không? |
| Hình chính | `TierLadder` (đã có) |
| Màn đầu | Thẻ kỳ này: "Kỳ này · ngày 18/30", số lớn "630.000 đ", dòng phụ "248 kWh · ~35.000 đ mỗi ngày". Thẻ bậc giá: "Đang ở bậc 4", `TierLadder`, "Còn 52 kWh tới bậc 5" |
| Dưới màn đầu | Thẻ "Dự kiến cuối kỳ" với chevron: "~1,22 tr đ, lên bậc 6" và một nút Primary. Hàng kỳ trước gần nhất với "+6%", chevron tới `/money/bills` |
| Nút Primary | Không có kế hoạch: "Lập kế hoạch tránh bậc 6" (sẽ sang bậc) hoặc "Lập kế hoạch tiết kiệm". Đang chạy: thay nút bằng hàng "Kế hoạch" với `Progress` tới `/plan` |
| VAT | Trong sheet "Cách tính" ở màn dự kiến; thẻ kỳ này đã gồm VAT như web |
| Trống | Chưa có giá điện hoặc chưa có nhà: "Chưa tính được tiền điện", nút "Thông tin điện" tới Cài đặt nhà |
| Dưới 7 ngày dữ liệu | Thẻ dự kiến chỉ còn "Cần thêm 4 ngày để dự kiến", không số 0 đ, không nút kế hoạch |
| Dùng lại | `AppHeader`, `CollapsingScrollView`, `ScreenHeader`, `Card`, `EyebrowCard`, `Headline`, `TierLadder`, `ActionCard`, `ListRow`, `Progress` |
| Mới | Không |

### 5.6 Dự kiến cuối kỳ money/forecast.tsx

Theo mock `#s-forecast`.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Cuối kỳ sẽ tốn bao nhiêu, chắc đến đâu? |
| Hình chính | Đường cộng dồn trong kỳ: thực tế liền, dự kiến nét đứt có quạt sai số, kỳ trước xám, vạch bậc giá nét đứt `warning` |
| Màn đầu | "Ngày 5/12, nhiều khả năng nhất", số lớn "~1,22 tr đ", thanh khoảng "1,12 tr đến 1,33 tr" với độ tin cậy ("8/10 khả năng"), chip "lên bậc 6 khoảng ngày 28", chip "+9% so với kỳ trước". Hình chính |
| Dưới màn đầu | Nhóm "Theo thiết bị": hàng mỗi thiết bị với "~ đ" cuối kỳ. Hàng "Cách tính" |
| Sheet | "Cách tính": độ tin cậy, lý do số thay đổi từ hôm qua (`change.parts`, mỗi phần một hàng có dấu + hoặc −), VAT. Nút `info` ở header mở cùng sheet |
| Dưới 7 ngày | `EmptyState` "Cần thêm 4 ngày để dự kiến" |
| Dùng lại | `DetailHeader`, `Card`, `ListGroup`, `ListRow`, `Badge`, `Actionsheet`, `SheetHeader` |
| Mới | `LineChart` dùng chung ở `src/components` (victory-native: đường, vùng tô, nét đứt, quạt, vạch ngang, chấm hôm nay). `RangeBar` trong `features/billing/components` |

### 5.7 Các kỳ trước money/bills.tsx

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Các kỳ trước tốn bao nhiêu? |
| Hình chính | `BarChart` tiền mỗi kỳ, 12 kỳ gần nhất, kỳ đang chọn tô `primary` |
| Màn đầu | Số lớn trung bình mỗi kỳ, hình chính, rồi danh sách kỳ: "Kỳ 10/2026", "412 kWh", "1,19 tr", "+6%" |
| Thao tác | Chạm cột hoặc hàng thì chọn kỳ đó, callout trên cột. Kéo tải lại |
| Trống | "Chưa có kỳ nào" |
| Dùng lại | `DetailHeader`, `BarChart`, `ListGroup`, `ListRow` |

### 5.8 Kế hoạch plan/index.tsx, plan/new.tsx, plan/history.tsx, `plan/[id].tsx`

Theo mock `#s-plan-new`, `#s-plan-run`, `#s-plan-history`. Gợi ý và con số tính bằng math.ts chép từ web.

| Màn | Câu hỏi | Hình chính | Nội dung |
| --- | --- | --- | --- |
| `plan/new` | Làm gì để tránh bậc cao? | Các thẻ việc có dấu check | Header có `close`, tiêu đề "Tránh bậc 6" hoặc "Kế hoạch tiết kiệm". Một dòng "Chọn tối đa 3 việc". Mỗi thẻ: việc, chip "8–12 kWh", chip "12 ngày". Dock dưới: tổng "13–19 kWh", chip "không lên bậc 6", "~45.000 đ", hàng "Bắt đầu: hôm nay" mở sheet 7 ngày tới, nút Primary "Bắt đầu (2/3)" |
| `plan/index` | Kế hoạch đang đạt tới đâu? | `BarChart` mỗi ngày với vạch mức cần đạt | Thẻ tint "Đã tiết kiệm · ngày 5/12", "9,4 / 16 kWh", `Progress`. Segmented "Theo ngày", "Theo tuần", "Từng việc". Hàng từng việc với "4/5 ngày đạt" và badge. Header: lịch sử và `more_vert` (sheet "Dừng kế hoạch", destructive, có `ConfirmDialog`) |
| `plan/history` | Các kế hoạch trước được gì? | Số lớn tổng đã tiết kiệm | "41 kWh", "qua 4 kế hoạch · ~130.000 đ". Danh sách theo năm, hàng có khoảng ngày, kWh, badge "đã tiết kiệm", "dùng nhiều hơn", "chưa rõ" |
| `plan/[id]` | Kế hoạch này được gì? | Như `plan/index` | Chỉ đọc, badge kết quả, không nút dừng |

| Mục | Nội dung |
| --- | --- |
| `/plan` không có kế hoạch chạy | `EmptyState` "Chưa có kế hoạch", nút "Lập kế hoạch" |
| Thiếu dữ liệu nền (`basis`) | `plan/new` hiện "Cần thêm vài ngày số đo để lập kế hoạch" |
| Giá điện bị gỡ khi đang chạy | Vẫn đọc kế hoạch từ bản ghi, banner nói vì sao không còn so được, như web |
| Khách | Tạo và dừng được (`spec.md` §7) |
| Daily | Không đổi: kế hoạch đo theo ngày |
| Dùng lại | `DetailHeader`, `BarChart` (prop `target` mới ở 5.4), `Progress`, `SegmentedControl`, `ListRow`, `Badge`, `RadioRow`, `ConfirmDialog` |
| Mới | `PlanActionPick` trong `features/plan/components` (thẻ chọn có check, nền tint khi chọn, không viền) |

### 5.9 Thống kê `(tabs)/stats.tsx`

Theo mock `#s-stats`.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Nhà dùng điện thế nào theo thời gian? |
| Hình chính | `LineChart` công suất, vùng xám "Thường lệ" từ mức thường ngày |
| Màn đầu | Segmented "24h", "7 ngày", "30 ngày", "90 ngày" (khoảng `day`, `week`, `month`, `quarter` của API). "Trung bình hôm nay" với số lớn W và chip so với thường lệ. Hình chính. Dữ liệu bị gộp (`coarsened`) thì chú thích "Gộp theo giờ" |
| Dưới màn đầu | 4 hàng: "Theo ngày, tuần, kỳ"; "Nhà tương tự" với "thấp hơn 18%"; "Điện chờ" với "142 W"; "Theo phòng" |
| Thao tác | Chạm và giữ trên chart hiện callout giờ và W. Kéo tải lại |
| Daily | Không có W: hình chính thành `BarChart` kWh 30 ngày, ẩn segmented và hàng "Điện chờ" |
| Dùng lại | `AppHeader`, `CollapsingScrollView`, `ScreenHeader`, `SegmentedControl`, `Card`, `ListGroup`, `ListRow` |
| Mới | `LineChart` (như 5.6) |

| Màn con | Câu hỏi | Hình chính | Nội dung |
| --- | --- | --- | --- |
| `stats/usage` | Dùng nhiều hơn hay ít hơn trước? | `BarChart` ngày hoặc tuần; `LineChart` kỳ này và kỳ trước khi chọn "Kỳ" | Segmented "Ngày", "Tuần", "Kỳ". Số lớn trung bình, chip so với kỳ trước. Công thức days.ts của web |
| `stats/rooms` | Phòng nào tốn nhất? | `StackBar` theo phòng | Hàng mỗi phòng: tiền, %, "~" cho dự báo. Chạm mở sheet thiết bị trong phòng, mỗi hàng tới `/devices/[id]`. Công thức rooms.ts |
| `stats/standby` | Điện chờ ban đêm tốn bao nhiêu? | `BarChart` mức nền mỗi đêm, 30 đêm | Số lớn "142 W", "~120.000 đ mỗi kỳ". Thẻ gợi ý một câu |
| `stats/peers` | Nhà tôi so với nhà giống mình? | Thang phân vị p10 đến p90, dấu "Nhà bạn" | Câu "Dùng ít hơn 62% nhà tương tự", chú thích "So với 35 nhà, 30 ngày qua". `kwh` null: "Công tơ thiếu số nên chưa so được". Công thức cohort.ts |

Mới: `PeerScale` trong màn `stats/peers` (chỉ một nơi dùng, chưa đưa ra `components`).

### 5.10 Thiết bị `(tabs)/devices.tsx`

Theo mock `#s-devices`.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Thiết bị nào tốn tiền nhất? |
| Hình chính | Danh sách xếp theo tiền kỳ này, số tiền và % thẳng cột bên phải |
| Màn đầu | Ô tìm "Tìm thiết bị" (lọc trên máy). Nhãn nhóm "Kỳ này · theo tiền". Hàng: tile, tên, dòng phụ ("820 W · đang bật" màu `primary-strong`, hoặc phòng), "259k", "41%". "Chưa rõ" luôn ở cuối với "Wappi đang học" |
| Thao tác | Chạm tới chi tiết. Kéo tải lại |
| Trống | Nhà mới: icon thiết bị, "Wappi đang học thiết bị nhà bạn". Tìm không thấy: "Không có thiết bị tên này" |
| Daily | Dòng phụ chỉ còn phòng |
| Dùng lại | `AppHeader`, `CollapsingScrollView`, `ScreenHeader`, `Input`, `ListGroup`, `ListRow`, `DeviceIcon` |
| Mới | Không |

### 5.11 Chi tiết thiết bị `devices/[id]/index.tsx`, `devices/[id]/runs.tsx`

Theo mock `#s-device` và `#s-device-sheet`, đổi theo §2.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Thiết bị này tốn bao nhiêu và có lạ không? |
| Hình chính | `BarChart` kWh mỗi ngày 30 ngày, 7 cột dự báo nét đứt ở cuối |
| Màn đầu | Tile lớn, tên, chip "820 W" khi đang bật. Banner bất thường nếu có cảnh báo mở của thiết bị, kèm hai nút phản hồi. Hai thẻ số: "TB khi bật 910 W" (`typical_w` làm chú thích), "Kỳ này 259k đ" với "41% cả nhà" (`home_share`) |
| Dưới màn đầu | Hình chính. Hàng "Lượt chạy" với "6 lần hôm nay" tới `runs`. Hàng "Cảnh báo cho thiết bị" với số đang theo dõi, mở sheet thêm (5.4). Thẻ gợi ý (`tip`) với nút secondary "Thêm vào kế hoạch" |
| Sheet `more_vert` | `SwitchRow` "Báo khi bật", "Báo khi tắt"; hàng "Thêm cảnh báo" |
| `runs` | Câu hỏi: thiết bị chạy lúc nào? Hình chính: `LineChart` công suất 24 giờ, dải tô cho từng lượt chạy. Dưới là danh sách lượt: giờ bật, giờ tắt, thời lượng, kWh |
| 404 | `EmptyState` "Không tìm thấy thiết bị", nút "Về danh sách" |
| Daily | Ẩn chip W, thẻ "TB khi bật", hàng "Lượt chạy"; route `runs` hiện thông báo daily |
| Khách | Ẩn nút phản hồi, hàng cảnh báo, sheet `more_vert` |
| Dùng lại | `DetailHeader`, `DeviceIcon` (`lg`), `Card`, `BarChart` (projection có sẵn), `Banner`, `ListRow`, `SwitchRow`, `EyebrowCard`, `Actionsheet` |
| Mới | Không, ngoài `LineChart` |

### 5.12 Wappi `(tabs)/wappi.tsx`, wappi/voice.tsx

Theo mock `#s-wappi` và `#s-wappi-chat`. Giao diện hội thoại, lịch sử, tìm, đổi tên, ghim, xoá, đánh giá đã có (`screens/wappi`); phần mới là luồng thật.

| Mục | Nội dung |
| --- | --- |
| Câu hỏi | Hỏi gì về điện nhà mình cũng được |
| Hình chính | Trống: Wappi lớn và lời chào serif. Đang chat: câu trả lời mới nhất với widget |
| Header | Trái: lịch sử (sheet hội thoại đã có). Phải: tai nghe (rảnh tay) và hội thoại mới |
| Câu trả lời | Dòng bước một dòng có spinner ("Đang xem hoá đơn…"), chạm để mở các bước. Chữ chạy theo `token`. Widget theo `kind` (10 loại); loại lạ thì bỏ. Chip nguồn. Hàng "Đã gửi 2 mục ra ngoài" mở sheet danh sách. Hàng hành động: chép, đọc, thích, không thích |
| Widget theo dõi | Thẻ có `label`, câu ngưỡng, badge trạng thái; watch đã hết thì badge "Đã kết thúc" (`GET /insights/watches`) |
| Widget `chart` | Dùng `LineChart` hoặc `BarChart`; link "Xem truy vấn" mở sheet SQL bằng Geist Mono |
| Ô soạn | Trống chữ: nút mic. Có chữ: nút gửi. Đang trả lời: nút dừng |
| Đồng ý | Lần gửi đầu khi chưa đồng ý `wappi`: sheet "Cho Wappi xem số liệu nhà?", nút Primary "Cho phép", ghost "Để sau". Không dùng dialog vì đây không phải việc không hoàn tác được |
| Thông tin cá nhân | Câu hỏi có số điện thoại, email: banner trên ô soạn "Câu hỏi có thông tin cá nhân. Xoá rồi gửi", nút gửi tắt (privacy.ts) |
| Mất mạng giữa chừng | Giữ phần đã nhận, `Banner tone="error"` dưới câu trả lời "Mất kết nối", nút "Gửi lại" |
| Ngoại tuyến | Ô soạn tắt, banner info |
| Ghi âm | Chạm mic lần đầu: hộp thoại quyền micro của Android (hỏi đúng lúc). Đang ghi: chấm đỏ, đồng hồ "0:12", nút "Huỷ" ghost và nút dừng. Xong: chữ vào ô soạn để người dùng xem rồi gửi |
| Đọc câu trả lời | Nút loa trong hàng hành động; đang đọc thì thành nút dừng |
| `wappi/voice` | Câu hỏi: nói chuyện không cần tay. Hình: Wappi lớn. Một nhãn trạng thái "Đang nghe", "Đang nghĩ", "Đang nói". Một dòng chữ cuối. Nút "Kết thúc". Im 700 ms thì hết lượt; chờ 15 s không nói thì dừng và hiện "Chạm để nói tiếp". Đọc từng câu khi đang trả lời |
| Đổi nhà, đăng xuất | Huỷ luồng và tiếng đang phát, không ghi vào cache người cũ |
| Daily, khách | Dùng như mọi người; dữ liệu Wappi đọc do backend giới hạn |
| Dùng lại | `WappiAvatar`, `WidgetView`, `widget-charts`, `ChatBubble`, `AnswerCard`, `ConversationSheet`, `FeedbackSheet`, `Banner`, `Actionsheet`, `SheetHeader`, `RoundIconButton` |
| Mới | `VoiceMode` (màn `wappi/voice`), `RecordingBar` trong `features/copilot/components` |

### 5.13 Cài đặt (đã có, sửa nhỏ)

| Màn | Thay đổi |
| --- | --- |
| `settings/notifications` | Thêm hàng đầu "Trên máy này" (§4). Ba công tắc áp cho cả email và điện thoại (D2) |
| `settings/privacy` | Thêm hàng destructive "Xoá mọi hội thoại" ở nhóm cuối, có `ConfirmDialog` nói rõ mất gì |
| `settings/home` | Ô "Tìm thành viên" trên danh sách khi nhà có hơn 5 người, lọc trên máy |
| `settings/account` | Đăng xuất và xoá tài khoản gỡ đăng ký thiết bị trước (N4) |

## 6. Component mới, gom lại

| Component | Nơi đặt | Dùng ở |
| --- | --- | --- |
| `LineChart` | src/components/line-chart.tsx | Thống kê, dự kiến, lượt chạy, kỳ so kỳ, widget `chart` |
| `BarChart` prop `target` | sửa `src/components/bar-chart.tsx` | Thêm cảnh báo, kế hoạch |
| `Badge` biến thể `success`, `warning` | sửa `src/skin/badge.ts` | Cảnh báo, kế hoạch |
| `BellButton` | `src/screens/app-header` | Header 4 tab |
| `RangeBar` | `features/billing/components` | Dự kiến |
| `NumberStepper` | `features/alerts/components` | Thêm cảnh báo |
| `PlanActionPick` | `features/plan/components` | Lập kế hoạch |
| `PeerScale` | src/screens/stats | Nhà tương tự |
| `VoiceMode`, `RecordingBar` | `features/copilot/components` | Wappi |
| `usePullRefresh` | `src/hooks` | Mọi màn có kéo tải lại |

Mọi component mới đọc role màu, có `accessibilityLabel` tóm tắt cho chart, nhãn trục là `Text` ngoài canvas, và có ảnh
sáng, tối khi nghiệm thu giai đoạn.

> Hạn chế: thiết kế này chưa có mock HTML cho các màn mới ngoài `index.html`. `spec.md` §7 đã chọn cách dựng bằng khối
> có sẵn rồi chỉnh theo ảnh chụp emulator; mỗi giai đoạn so ảnh với bảng ở §5.
