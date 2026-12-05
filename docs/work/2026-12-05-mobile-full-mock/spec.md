# Spec: app mobile đủ mọi màn (mock)

Intent: `docs/work/2026-12-05-mobile-full-mock/intent.md`. Status: approved (người dùng uỷ quyền, coordinator tự duyệt; planner tự
quyết các điểm mở, lý do ghi tại chỗ). Record: none. Lane L.

Viết theo: `docs/architecture.md`, `docs/components.md`, `docs/design-system.md`, `docs/data-fetching.md`, `.claude/rules/{ui,data-layer,state}.md`,
docs/mockups-mobile/_direction.md (mục "Chốt sau khi người dùng xem 3 màn" thắng mọi chỗ trái), nghiệp vụ `docs/business/0*/README.md`.

## 1. Nguồn đã đối chiếu

| Nguồn | Kết quả |
|---|---|
| Web `http://localhost:11092/` trả 500 | Log wattprint-nextjs/apps/dashboard/.next/dev/logs/next-development.log: `Failed to generate static paths for /[locale]` rồi `Jest worker encountered 2 child process exceptions, exceeding retry limit` (00:55, sau ~55 phút chạy; worker static-params của `next dev` chết hai lần và không tự hồi). Không phải lỗi code: `/sign-in` vẫn 200. Đã khởi động lại `next dev --port 11092` (log mới: scratchpad của planner), `/` trả 307 → `/dashboard` 200. Nếu tái diễn: khởi động lại dev server. |
| Web qua trình duyệt (phiên khách demo, nhà REFIT House 2) | Đã xem: Tổng quan, Hoá đơn, Thống kê, Thiết bị, Cảnh báo, Kế hoạch, Wappi, Cài đặt/Nhà, Cài đặt/Quyền riêng tư. Chưa mở: chi tiết thiết bị (bấm hàng không điều hướng trong lần thử), lịch sử/bản ghi kế hoạch, Tài khoản, Thông báo; các màn này lấy từ docs/business và mã apps/dashboard. |
| Mockup docs/mockups-mobile | Coordinator đã duyệt 4 ảnh `shots/{now,money,wappi-screen,devices}-{light,dark}.png` là chuẩn thiết kế; sửa theo mục cuối _direction.md ("Duyệt"): bỏ nút mic, "Làm ngay" thành hành động có thật, dùng bảng cỡ chữ của app, Wappi ở tab là PNG tĩnh. Bảng cỡ chữ, tương phản, khối giao diện: docs/mockups-mobile/README.md. Màn chưa vẽ (Thống kê, chi tiết, cảnh báo, cài đặt, trạng thái) dựng thẳng trong Expo bằng cùng bộ khối. |
| Emulator `emulator-5554` | App `com.dafoggo.wattprint.dev` đã cài và **đang đăng nhập** (màn Trang chủ cũ). Metro đang nghe 11094. |

## 2. Yêu cầu

| # | Yêu cầu (kiểm được) |
|---|---|
| R1 | Thanh tab `NativeTabs` (Material 3) đúng thứ tự: Đang dùng `/`, Tiền điện `/money`, Wappi `/wappi`, Thống kê `/stats`, Thiết bị `/devices`. |
| R2 | Mọi màn tab có chuông (→ `/alerts`, chấm đỏ khi còn cảnh báo chưa xem) và ảnh đại diện chữ tắt (→ `/settings`) ở góc phải đầu màn. |
| R3 | Mọi màn, dialog, sheet, trạng thái ở bảng §4 tồn tại, mở được bằng deep link hoặc thao tác, dữ liệu giả. |
| R4 | Không gọi API mới. Dữ liệu đi qua TanStack Query (`<feature>/queries.ts`) với `queryFn` giả; đổi sang API thật chỉ thay `queryFn`. |
| R5 | Auth thật giữ nguyên: không sửa `src/lib/auth-*`, `src/lib/session.ts`, `src/stores/auth-store.ts`, `src/app/(auth)/**`, `src/screens/auth/**`, `Stack.Protected` trong `src/app/_layout.tsx`. Đăng nhập Google/email, đăng xuất, `ProfileCard` (`/users/me`) vẫn thật. |
| R6 | Kịch bản mock chọn được trong `/settings/dev` (chỉ `__DEV__`): `normal`, `loading`, `error`, `empty`, `noHome`, `daily`, `viewer`. Mỗi màn dữ liệu hiển thị đúng trạng thái tương ứng (§5). |
| R7 | Luật chữ của _direction.md: màn đầu (390x844 dp, trừ thanh trạng thái và tab) không vượt số từ ở bảng §3; không chip trang trí, không hai nút trong một thẻ, không đoạn văn. Tiền phụ viết gọn (`842k đ`, `1,3tr đ`). 4 màn đã có ảnh duyệt thì bố cục, nội dung và số chữ theo ảnh (kể cả dòng phụ "Xếp theo tiền kỳ này." ở Thiết bị). |
| R8 | Một hình chính mỗi màn, vẽ thật (không khung trống), chiếm phần lớn màn đầu. Cỡ chữ theo bảng "Kích thước" của docs/mockups-mobile/README.md (thang Tailwind của app: 30/24/18/16/14/12). |
| R9 | en và vi cùng khoá; chuỗi hiển thị qua i18n; tên thiết bị trong mock là tiếng Việt (dữ liệu, không dịch). |
| R10 | Chế độ sáng và tối đều đúng token; không màu cứng (guard tests xanh). |
| R11 | Wappi là nhân vật thật của web (wappi.avatar.json), vẽ sẵn thành PNG: `idle` ở icon tab (giữ màu, `renderingMode: 'original'`), `playful` ở đầu màn Wappi, `happy` cạnh câu trả lời. Không thêm thư viện, không bật worklets Bundle Mode (§7). |
| R12 | `pnpm format:check && pnpm check` xanh; ảnh chụp emulator sáng/tối từng màn nằm ở `docs/work/2026-12-05-mobile-full-mock/shots/`; `logcat ReactNativeJS` không có dòng `E`. |

## 3. Luật chữ (chép từ _direction.md)

| Loại màn | Tối đa từ màn đầu | Hình chính |
|---|---|---|
| Đang dùng | 47 (ảnh duyệt; 6 là số bậc) | thang bậc kỳ |
| Tiền điện | 46 (ảnh duyệt) | thanh tiền theo thiết bị |
| Thống kê, Hoá đơn, Kế hoạch | 40 | thanh tiền/bậc, biểu đồ |
| Thiết bị | tên + 1 dòng phụ mỗi hàng | icon màu |
| Chi tiết thiết bị | 35 | icon to, 2 thẻ số, cột theo ngày |
| Cảnh báo, Wappi, Cài đặt | mỗi hàng ≤ 12 | không đoạn văn |

## 4. Bảng màn → route

Cột "Giữ" là nội dung ở màn đầu; "Đẩy" là nội dung web chuyển sang chi tiết, sheet hoặc màn khác. Route tính trong `src/app/(app)/`.

### 4.1 Tab

| Màn mobile | Route Expo | Nguồn web | Câu hỏi | Hình chính | Giữ | Đẩy |
|---|---|---|---|---|---|---|
| Đang dùng | `(tabs)/index.tsx` → `/` | 03-MH-01 Tổng quan (`DeviceMix`, `BillSummary`, `AlertList`, `DeviceTimeline`, `WeatherCard`) | Cuối kỳ hết bao nhiêu, cần làm gì ngay | Thang 6 bậc (rộng theo kWh của bậc, cao theo giá), phần đã dùng đậm, phần dự kiến đến cuối kỳ nhạt, mốc "Hôm nay" và "Cuối kỳ" | Headline "Cuối kỳ ≈ 1,3tr đ." + 1 dòng "Sang bậc 6 từ 11/12."; thẻ NÊN LÀM (1 gợi ý tiết kiệm, nút "Lập kế hoạch" → `/plan?pick=<suggestionId>`; app không điều khiển thiết bị); thẻ ĐANG BẬT (W hiện tại + `StackBar` + chú giải thiết bị lớn nhất và "N thiết bị khác", chevron → `/devices`) | Danh sách cảnh báo → chuông; lượt chạy → chi tiết thiết bị; DeviceMix → Thiết bị/Tiền điện; chi tiết hoá đơn → `/bill`; thời tiết → widget Wappi |
| Tiền điện | `(tabs)/money.tsx` → `/money` | 04-MH-01 Hoá đơn (`BillOverview`, `TierLadder`, `PastBills`), tóm tắt 05-MH-01 | Tiền đến từ đâu, có kịp mục tiêu không | Số tiền kỳ đến nay + thanh xếp chồng theo thiết bị; segmented "Thiết bị / Bậc giá" đổi hình sang thang bậc | Số tiền + 1 dòng so cùng ngày kỳ trước; 4 hàng chú thích (3 thiết bị lớn + Còn lại, ước tính có "≈"); thẻ KẾ HOẠCH ("Đã tiết kiệm 18k / 41k đ.", thanh tiến độ, "Kịp trước 14/12.") → `/plan`; thẻ CÁC KỲ ("Kỳ trước 1,18tr đ.", 6 cột, kỳ này cột dự kiến viền đứt) → `/bill/history` | Khoảng dự báo, VAT, giá từng bậc, "thiếu dữ liệu", kỳ trước → `/bill` |
| Wappi | `(tabs)/wappi.tsx` → `/wappi` | 07-MH-01 Copilot (`CopilotWorkspace`, `CopilotThread`, `CopilotComposer`, widgets) | Hỏi gì cũng được về nhà mình | Wappi (`playful`) + "Hỏi gì về nhà mình cũng được."; câu trả lời là `AnswerCard` có số và thanh xếp hạng (ước tính vạch đứt) | Nút + (hội thoại mới) ở đầu màn; `ChatBubble` của người dùng; `SuggestionChips` cuộn ngang trên ô nhập; ô nhập không có mic | Lịch sử hội thoại → sheet; nguồn/dữ liệu gửi ra của câu trả lời → sheet; đánh giá xấu → sheet |
| Thống kê | `(tabs)/stats.tsx` → `/stats` | 03-MH-02 (`PowerChart`, `UsageCompare`, `DailyTrend`, `CycleCompare`, `RoomSpending`, `Standby`, `PeerCompare`, `BillForecast`) | Dùng hơn hay kém | Biểu đồ kWh tràn ngang, segmented Ngày/Tuần/Tháng/Quý, kỳ trước vẽ mờ chồng lên | Headline "Ít hơn 5% kỳ trước"; thẻ HỘ TƯƠNG TỰ (1 số) → `/stats/peers`; thẻ ĐIỆN CHỜ (1 số W) → `/stats/standby`; thẻ THEO PHÒNG (1 số phòng tốn nhất) → `/stats/rooms` | `BillForecast` → Tiền điện; `CycleCompare`/`DailyTrend`/`UsageCompare` gộp vào hình chính (segmented + kỳ trước) |
| Thiết bị | `(tabs)/devices.tsx` → `/devices` | 03-MH-03 `DeviceList` | Cái nào tốn tiền nhất | Danh sách xếp theo tiền kỳ này: icon màu, tên, dòng phụ (chấm xanh + W nếu đang bật, không thì phòng), bên phải tiền và %, thanh tỉ trọng (vạch đứt khi ước tính chưa chắc) | Dòng "Xếp theo tiền kỳ này."; "Chưa nhận ra" xếp theo tiền như hàng khác; tiền ước tính độ tin cậy thấp có "≈" | Sparkline 7 ngày, công suất, kWh hôm nay → chi tiết thiết bị; ô tìm kiếm bỏ (≤ 12 thiết bị) |

### 4.2 Màn chi tiết (Stack trên tab, ẩn tab bar)

| Màn | Route Expo | Nguồn web | Câu hỏi | Hình chính | Giữ | Đẩy |
|---|---|---|---|---|---|---|
| Chi tiết thiết bị | `devices/[id].tsx` | 03-MH-04 (`DeviceStats`, `DeviceDays`, `PowerChart`, `DeviceTimeline`, `DeviceAbout`, `DeviceForecast`, `DeviceAlerts`) | Nó tốn bao nhiêu | Icon to + cột kWh 30 ngày | Headline "Kỳ này 318k đ"; 2 thẻ số (hôm nay kWh, đang chạy W hoặc "Tắt") | Dưới màn đầu: công suất 24h, lượt chạy 24h, dự báo cuối kỳ, bất thường, về thiết bị (loại, phòng, độ tin cậy NILM); nút "Theo dõi" → `/alerts/new?device=<id>`; "Lập kế hoạch" → `/plan?pick=<suggestionId>`. Nút trước/sau của web bỏ (quay lại danh sách đủ nhanh). |
| Hoá đơn kỳ này | `bill/index.tsx` | 04-MH-01 `BillOverview` | Đang ở bậc nào, cuối kỳ bao nhiêu | Thang bậc lớn có giá từng bậc | Dự kiến cuối kỳ + khoảng; tiến độ ngày trong kỳ | Bảng bậc/VAT dưới màn đầu; cảnh báo "thiếu dữ liệu" 1 dòng; "Lập kế hoạch tránh bậc" → `/plan` |
| Các kỳ trước | `bill/history.tsx` | 04-MH-01 `PastBills` | Kỳ này so các kỳ trước | Cột tiền 6 kỳ | Danh sách 6 kỳ: tháng, tiền, kWh | "Biểu đồ 12 tháng" của web → `/stats` (Quý) |
| Kế hoạch | `plan/index.tsx` | 05-MH-01 `SavingsPlan` (`PlanBuilder` / `PlanProgress`) | Có kịp mục tiêu không | Lập: danh sách gợi ý có ô chọn + tổng tiết kiệm. Đang chạy: đường tiết kiệm cộng dồn so với mục tiêu | Lập: chọn 1–3 việc, ngày bắt đầu (sheet chọn trong 7 ngày tới), nút Bắt đầu. Chạy: headline "Đã tiết kiệm 18k / 41k đ", segmented theo tuần, nút Dừng (giữ để dừng) | Kết quả từng thiết bị dưới màn đầu; lịch sử → `/plan/history` |
| Lịch sử kế hoạch | `plan/history.tsx` | 05-MH-02 `PlanHistory` | Các kế hoạch trước ra sao | Danh sách, mỗi hàng 1 số kết quả | Nhãn "Mẫu" khi không phải của mình | — |
| Bản ghi kế hoạch | `plan/[id].tsx` | 05-MH-03 `PlanRecord` | Kế hoạch này tiết kiệm bao nhiêu | Cột tiết kiệm theo tuần | Kết quả, việc đã làm, thiết bị; trước/sau trong lịch sử | — |
| Cảnh báo | `alerts/index.tsx` | 05-MH-04 `AlertList`, `WatchList` | Có gì cần chú ý | Danh sách cảnh báo (icon, 1 dòng, thời gian, chấm chưa xem) | Mục ĐANG THEO DÕI (watch `active`/`broken`); nút + ở đầu màn → `/alerts/new` | `AutoAlerts` → `/settings/notifications` (một chỗ cho "cái gì báo tôi"); chi tiết cảnh báo → sheet |
| Thêm cảnh báo | `alerts/new.tsx` (formSheet) | `AddAlert` | Báo tôi khi nào | Chọn mẫu: ngày, kỳ, công suất, theo thiết bị | Ngưỡng + nút Lưu; `?device=` chọn sẵn thiết bị | Quyền `daily` bỏ mẫu công suất và thiết bị |
| Hộ tương tự | `stats/peers.tsx` | `PeerCompare` (05-NV-08) | Nhà mình so hộ giống mình | Thanh vị trí trong nhóm | 1 số % + cỡ nhóm | — |
| Điện chờ | `stats/standby.tsx` | `Standby` | Điện chờ tốn bao nhiêu | Cột điện nền theo ngày | W nền + tiền/tháng; nút "Giảm điện chờ" → `/plan?pick=standby` | — |
| Theo phòng | `stats/rooms.tsx` | `RoomSpending` | Phòng nào tốn nhất | Thanh ngang theo phòng | Tên phòng + tiền | — |
| Cài đặt | `settings/index.tsx` | Settings layout 4 tab | — | Thẻ hồ sơ (thật) | Hàng: Nhà, Tài khoản, Thông báo, Quyền riêng tư, Giao diện, Ngôn ngữ, Đăng xuất; khách demo: "Đang xem nhà demo · Đổi" (R14 đợt 3) | Kiểm SecureStore, modal mẫu, kịch bản mock → `/settings/dev` |
| Nhà | `settings/home.tsx` | 02-MH-01 `HomeSettingsForm`, `HomeLocation`, `Members`, `JoinHome` | Ai dùng nhà này | Danh sách thành viên | Hồ sơ nhà (các trường như web), tỉnh (sheet chọn), tạo mã mời (sheet hiện mã + Chia sẻ), mức dữ liệu giờ/ngày, gỡ, rời nhà (xác nhận) | Viewer: chỉ JoinHome (nhập mã) |
| Tài khoản | `settings/account.tsx` | 01-MH-02 | — | Thẻ hồ sơ (thật) | Hàng Sửa hồ sơ, Đổi mật khẩu, Xác thực 2 bước, Phiên đăng nhập (mock: không làm gì, nối ở đợt 2 auth); Xoá tài khoản → sheet xác nhận liệt kê phần mất | Khách demo ẩn sửa hồ sơ và bảo mật |
| Thông báo | `settings/notifications.tsx` | 06-MH-01 + `AutoAlerts` | — | Danh sách switch | Quyền email; 3 loại thư; 2 cảnh báo tự động (bất thường, sắp sang bậc) | — |
| Quyền riêng tư | `settings/privacy.tsx` | 01-MH-03, 02-MH-02 (`SentOutside`, `Kept`, `DeleteData`, `EraseHistory`, `HowAi`) | Dữ liệu của tôi đi đâu | Hàng switch Wappi, Giọng nói | Mức Wappi giờ/ngày (chủ nhà); Đang giữ gì; Xoá lịch sử (sheet chọn ngày/toàn bộ + xác nhận); Xoá hội thoại Wappi; Xuất dữ liệu (mock); Cách AI dùng dữ liệu (sheet) | Nhật ký gửi ra → `settings/privacy-log.tsx` |
| Nhật ký gửi ra | `settings/privacy-log.tsx` (formSheet) | `SentOutside` log dialog | Đã gửi gì cho ai | Danh sách nhóm theo ngày | Bên nhận, loại, mức dữ liệu; trống có trạng thái riêng | — |
| Nhà phát triển | `settings/dev.tsx` (chỉ `__DEV__`) | — (màn kiểm nền hiện có) | — | — | Kịch bản mock (R6), kiểm SecureStore, modal mẫu | — |

### 4.3 Sheet và dialog trong màn (không có route)

| Sheet/dialog | Ở màn | Nguồn web | Nội dung |
|---|---|---|---|
| Chi tiết cảnh báo | Cảnh báo | `AlertList`, `AlertFeedback`, `SeenAlert` | 1 câu mô tả, nút mở thiết bị, phản hồi Đúng/Sai (cảnh báo mô hình), tự đánh dấu đã xem |
| Huỷ theo dõi | Cảnh báo | `WatchList` | Xác nhận huỷ |
| Ngày bắt đầu kế hoạch | Kế hoạch | DatePicker | 7 ngày tới dạng hàng chọn (không dùng DateTimePicker alpha) |
| Lịch sử hội thoại | Wappi | Sheet lịch sử | Tìm, mở, đổi tên, ghim, xoá + hoàn tác 5 giây |
| Đồng ý Wappi | Wappi (lần gửi đầu khi chưa đồng ý) | `ConsentDialog` | Gửi gì, cho ai; Đồng ý / Không |
| Đánh giá xấu | Wappi | Feedback | Lý do + chia sẻ hội thoại |
| Dữ liệu gửi ra của câu trả lời | Wappi | `CopilotMessage` | Nguồn, truy vấn, dữ liệu gửi |
| Chọn tỉnh | Nhà | `HomeLocation` | Danh sách tỉnh, bỏ chọn |
| Mã mời | Nhà | `Members` | Mã, hạn, Chia sẻ (Share API của RN) |
| Gỡ thành viên / Rời nhà | Nhà | `Members` | Xác nhận |
| Xoá tài khoản | Tài khoản | `DeleteAccountRow` | Phần sẽ mất, lỗi `home_has_members` (kịch bản) |
| Xoá lịch sử | Quyền riêng tư | `EraseHistory` | Trước ngày / toàn bộ, xác nhận, kết quả |
| Cách AI dùng dữ liệu | Quyền riêng tư | `HowAi` | Các hàng ≤ 12 từ |
| Chọn nhà demo | Không có nhà, Cài đặt (khách demo) | `DemoHomePicker` | Danh sách nhà demo; mock: chọn thì đổi tên nhà hiện ở Cài đặt |

### 4.4 Màn không đưa lên mobile

| Web | Lý do |
|---|---|
| 09-MH-01 Landing | Marketing cho người chưa có app; cửa hàng ứng dụng thay vai trò này; app đã có màn đăng nhập. |
| 09-MH-02/03 Privacy, Terms | Mở URL web trong trình duyệt (đợt 1 auth đã có link ở sign-in). |
| 08 Quản trị Text2SQL (nguồn, siêu dữ liệu, chỉ mục, validate) | Công cụ vận hành, web cũng không có màn; người dùng thấy Text2SQL qua widget Wappi. |
| 03-NV-06..10, NILM, replay, export, Telegram, health | Vận hành và tích hợp dịch vụ, không có UI. |
| 01-MH-04..06 Keycloak login/register/reset | Trang Keycloak mở trong trình duyệt hệ thống (luồng auth thật). |
| Sidebar, breadcrumb, panel Wappi Ctrl+J | Khung desktop; tab bar và tab Wappi thay. |
| Voice mode Wappi | Web đang tạm ngưng; ẩn nút micro thay vì hiện trạng thái tạm ngưng. |
| Ô tìm thiết bị, nút trước/sau thiết bị | Nhà có ≤ 12 thiết bị. |
| Thời tiết trên Tổng quan | Không trả lời câu hỏi "cuối kỳ bao nhiêu"; còn trong widget Wappi `weather`. |
| `/energy/stream` (SSE) | Web cũng không dùng. |

## 5. Trạng thái (kịch bản mock)

| Kịch bản | Màn dữ liệu hiển thị |
|---|---|
| `normal` | Dữ liệu đầy đủ. |
| `loading` | `LoadingState` (queryFn không trả). |
| `error` | `ErrorState` với `NetworkError`, nút thử lại. |
| `empty` | `EmptyState` theo màn: chưa có số đo (Đang dùng, Tiền, Thống kê), chưa nhận ra thiết bị, chưa có cảnh báo (kèm "Nhờ Wappi theo dõi" → `/wappi`), chưa có kế hoạch, hội thoại trống. |
| `noHome` | Các tab dữ liệu hiện `NoHome`: nhập mã mời + "Xem nhà demo" (sheet chọn nhà). |
| `daily` | Ẩn công suất tức thời và lượt chạy; 1 dòng "Theo ngày" ở hình chính; sheet thêm cảnh báo bỏ mẫu công suất/thiết bị. |
| `viewer` | Khách demo: ẩn thêm/đánh dấu/phản hồi cảnh báo, sửa hồ sơ, bảo mật, mã mời, quản lý thành viên; được lập/dừng kế hoạch riêng (như web). |
| Mất mạng | Không mock; `OfflineState` của nền chạy như cũ. |

## 6. Thiết kế

| Mục | Quyết định | Lý do |
|---|---|---|
| Điều hướng | `src/app/(app)/_layout.tsx` thành `Stack` (headerShown false); `(app)/(tabs)/_layout.tsx` giữ `NativeTabs`; tab là file phẳng `(tabs)/<tab>.tsx`; mọi màn chi tiết, cảnh báo, cài đặt nằm trong Stack của `(app)` (ẩn tab bar). Bỏ quy ước "mỗi tab một thư mục có Stack riêng" và cập nhật AGENTS.md, `docs/architecture.md`, `docs/design-system.md` trong task 1. | Một màn chi tiết được mở từ nhiều tab (thiết bị từ Đang dùng, Tiền, Thiết bị, Wappi); một Stack chung tránh lặp route. |
| Route cố định từ task 1 | Task 1 tạo đủ mọi route ở §4, mỗi route render một screen giữ chỗ trong `src/screens/<nhóm>/`. Task sau chỉ sửa thư mục của mình. | Chạy song song không đụng file route. |
| Dữ liệu | Mỗi feature: `schemas.ts` (Zod), mock-data.ts (parse lúc nạp), `queries.ts` (key factory + `queryOptions`, `queryFn: () => mockResponse(...)`). Ghi giả (đánh dấu đã xem, bắt đầu kế hoạch...) sửa cache bằng `queryClient.setQueryData`, mất khi tải lại. | Đổi sang API thật chỉ thay `queryFn` và mutation. |
| Quyền theo nhà | Query `homeQuery` (feature `household`) trả `null` khi `noHome`, `role: 'viewer'` khi `viewer`, `detail: 'daily'` khi `daily`. Màn đọc query này để chọn NoHome, ẩn thao tác ghi, ẩn số W, như DAL của web. | Màn không đọc thẳng tên kịch bản; nối thật chỉ đổi `queryFn`. |
| Kịch bản | Store `src/stores/mock-scenario-store.ts` (Zustand, không lưu) + `src/lib/mock.ts` `mockResponse`. Đổi kịch bản gọi `queryClient.resetQueries()`. | Một chỗ, không đụng auth. |
| Vào mock khi đã đăng nhập | Không có đường vòng auth. Sau đăng nhập thật, `(app)` hiện mock. Emulator-5554 đã đăng nhập; worker không đăng xuất. Hết phiên thì báo coordinator. | R5; không thêm cửa sau vào cổng phiên. |
| Kịch bản số (một nhà) | Theo docs/mockups-mobile/README.md: nhà "Thảo Điền", kỳ 15/11–14/12, `MOCK_NOW = 2026-12-05T19:00:00+07:00` (ngày 21/30). Tiền tính từ kWh bằng biểu giá trong migration wattprint-fastapi/services/core/alembic/versions/public/20261101_d7b3f9a2c6e4_initial_billing_module.py + VAT 8% (web đang hiện VAT 8%); dự báo cuối kỳ = kWh đến nay × 30/21. Chọn kWh sao cho số gần ảnh duyệt (842k đến nay, ≈1,3tr cuối kỳ, sang bậc 6 từ 11/12); số tính ra thắng số trên ảnh. Thiết bị như ảnh Thiết bị (điều hoà ×2, bình nóng lạnh, tủ lạnh, chưa nhận ra, máy giặt, nồi cơm, ti vi, ...); tổng tiền thiết bị = tiền nhà. | Số trên mọi màn khớp nhau; không bịa giá. |
| Màu biểu đồ | Thêm token `--grid` (xanh dương: icon thiết bị, đoạn thứ ba của thanh) và `--neutral` (xám biểu đồ), giá trị và tỉ lệ ở docs/mockups-mobile/index.html `:root`/`.dark` và README (grid sáng 3,32:1, neutral 3,40/3,55:1), có cặp trong `PAIRS` của contrast test. | Thanh xếp chồng cần > 1 màu; không màu cứng. |
| Font | Giữ font hệ thống (câu hỏi mở của designer về Plus Jakarta Sans: không thêm font, không thêm `expo-font` asset). | Ít thay đổi; đổi font là quyết định riêng của người dùng. |
| Icon thiết bị | `expo-symbols` (đã cài) với tên Material Symbols trên Android. | Không thêm thư viện. |
| Biểu đồ | `victory-native` 42 + Skia (đã cài) cho cột, đường, vùng, donut; `TierLadder` bằng `react-native-svg` (như designer); thanh xếp chồng và thanh tỉ trọng là `View` flex. | Có sẵn. |
| Sheet | Hand-copy `actionsheet` (stable, không trong danh sách alpha) từ template Uniwind của gluestack v5 vào src/components/ui/actionsheet, ghi lệch vào README "Decisions". Route sheet dùng `presentation: 'formSheet'`. | BottomSheet là alpha; Modal giữa màn không hợp sheet dưới. |
| Wappi | PNG vẽ sẵn từ nhân vật thật: `assets/images/wappi-{idle,playful,happy}.png` (@3x), dựng một lần bằng `docs/work/2026-12-05-mobile-full-mock/render-wappi.mjs` (theo docs/mockups-mobile/wappi-render.mjs: `@bible-strong/avatar-core` + `sharp` có sẵn trong wattprint-nextjs/node_modules). Trạng thái theo features/copilot/moods.ts của web. | `avatar-react` của web cần react-dom; `avatar-react-native` cần worklets Bundle Mode (plugin babel + bọc Metro + tắt cho Jest/web) và Ajv `new Function` trên Hermes: cấu hình nặng cho một hình. Coordinator cho phép tĩnh. |
| Icon tab Wappi | `wappi-idle.png` qua `NativeTabs.Trigger.Icon src` với `renderingMode: 'original'` (giữ màu). | Designer đã kiểm `expo-router/build/native-tabs/common/elements.d.ts`: `src` nhận ảnh tĩnh, `original` giữ màu. |
| Chat mock | `replyTo(text)` trả câu trả lời soạn sẵn cho các câu gợi ý (có widget), câu khác trả lời "chưa có trong bản mock"; chờ 800 ms có chỉ báo. | Đủ để xem luồng; không gọi LLM. |
| Widget Wappi | Vẽ đủ loại của web: `kpi`, `donut`, `area`, `combo`, `table`, `devices`, `forecast`, `compare`, `peers`, `plan`, `standby`, `watch`, `weather`, `links`. | Text2SQL hiện qua widget. |
| i18n | Khoá mới tách file theo vùng: `src/i18n/locales/areas/<area>.<lang>.json`, gộp vào namespace `translation` dưới khoá gốc `<area>`; test: hai ngôn ngữ cùng khoá, không trùng khoá gốc. | Worker song song không sửa chung một file. |

Khối giao diện (tên theo designer, docs/mockups-mobile/README.md):

| Loại | Khối | Ở đâu |
|---|---|---|
| Dùng sẵn | `Card`, `Button`, `Progress`, `Text`/`Heading`, `RoundIconButton`, `Input`, `CollapsingScrollView`, `DetailHeader`, `Switch`, `Modal`, `states/*` | như hiện có |
| Tuỳ biến | `ScreenHeader` (slot `action` nhận `HeaderActions`: chuông + ảnh đại diện); `EnergyRangeSwitch` → `SegmentedControl` 2–4 lựa chọn; `EnergyChart` → `BarChart` (cột dự kiến viền đứt); `DeviceRow` (tiền, %, thanh tỉ trọng, vạch đứt); `Progress` dày hơn bằng `size`; `Actionsheet` hand-copy | `src/components/`, src/features/devices/components/ |
| Mới | `TierLadder`, `StackBar` + `Legend`, `EyebrowCard` (eyebrow + chevron), `Headline` (số tô màu), `ActionCard`, `DeviceIcon`, `WappiAvatar`, `ChatBubble`, `AnswerCard`, `SuggestionChips` | xem plan |

## 7. Areas of concern

| Điểm | Rủi ro | Cách xử lý |
|---|---|---|
| Wappi tĩnh | Người dùng có thể muốn Wappi chuyển động như web | Đường nâng cấp: `@bible-strong/avatar-react-native@1.3.0` + worklets Bundle Mode, việc riêng sau khi có quyết định; `WappiAvatar` giữ prop `state` để thay ruột không đổi chỗ gọi. |
| Icon tab Wappi cỡ nhỏ | PNG màu có thể mờ ở 24 dp | Kiểm trên emulator cả hai theme; cần thì vẽ lại cỡ lớn hơn. |
| Đợt 2–3 auth-parity (R6–R14) | Màn Tài khoản, Nhà, Quyền riêng tư, chọn nhà demo dựng mock trước rồi nối thật | Mock giữ đúng hành động và trạng thái lỗi của spec auth-parity (`kc_action`, `home_has_members`, `account_deleting`, viewer) để nối sau chỉ thay dữ liệu. |
| Đổi cấu trúc route | Deep link cũ `/energy`, `/settings` (tab) đổi nghĩa; test route cũ | Task 1 xoá route cũ, sửa test; `/settings` vẫn tồn tại (Stack). |
| Xoá smart-home cũ (`DeviceStatesProvider`, công tắc) | Core chỉ đọc NILM, công tắc là sai nghiệp vụ (03 "Điểm lệch") | Task 1 xoá provider và test của nó. |
| Một emulator, nhiều worker | Chụp nhầm màn của worker khác | Mỗi lần chụp: mở deep link rồi chụp ngay; tên ảnh theo task; nghi ngờ thì chụp lại. |
| Xác minh trên emulator thay điện thoại | AGENTS.md yêu cầu điện thoại thật cho UI | Coordinator chỉ định emulator-5554; điện thoại thật kiểm ở bước soát cuối nếu có. |
| Số từ màn đầu | Chữ tiếng Việt dài hơn tiếng Anh | Đếm trên bản vi. |

## Ngoài phạm vi

Nối API thật, push notification, voice, đổi realm, `eas build`, commit.

## Docs cần cập nhật (task cuối của plan)

`AGENTS.md` (Routes, EAS "first tab"), `README.md` (Decisions: actionsheet, avatar), `docs/architecture.md` (Current features, route layout),
`docs/design-system.md` (token biểu đồ, component mới, headers/tab), `docs/components.md` (bảng component mới), `.claude/skills/wattprint-base`
(router), docs/business/00-tong-quan/README.md mục Expo (thuộc repo docs gốc, chỉ ghi khi coordinator đồng ý).
