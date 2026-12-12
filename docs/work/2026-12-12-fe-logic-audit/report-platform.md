# Audit logic nền tảng Expo so với web

**2 MUST · 10 SHOULD · 5 MINOR.** Đối chiếu tĩnh web `e1797f9` và Expo `21a00b7`. `W/` là
`wattprint-nextjs/apps/dashboard/`, `A/` là `wattprint-expo/`, `S/` là
`W/app/[locale]/(dashboard)/(pages)/dashboard/settings/`, `B/` là `wattprint-fastapi/`.

## MUST

### PLT-01 — Bật Wappi có thể lưu mức chia sẻ rộng hơn lựa chọn

- **Web** cho chủ nhà lưu mức ngày/giờ riêng, kể cả khi Wappi tắt. Bật Wappi mở lời mời nêu dữ liệu, nơi nhận và chỉ ghi sau khi người dùng đồng ý. `S/privacy/_components/sent-outside.tsx:59`, `S/privacy/_components/sent-outside.tsx:71`, `S/privacy/_components/sent-outside.tsx:114`, `W/messages/vi/copilot.json:212`, `W/messages/en/copilot.json:212`.
- **App** gộp thành ba lựa chọn Off/Daily/Hourly. Nếu Wappi đang tắt, nhà đang ở mức giờ và chủ nhà chọn ngày, app ghi `granted: true` trước. Nếu PATCH mức ngày lỗi, quyền bật vẫn được lưu ở mức giờ. Nhánh này cũng bỏ qua lời mời đồng ý hiện có trong chat. `A/src/screens/settings/privacy.tsx:130`, `A/src/screens/settings/privacy.tsx:138`, `A/src/screens/settings/privacy.tsx:218`, `A/src/screens/wappi/workspace.tsx:146`, `A/src/screens/wappi/consent-sheet.tsx:24`.
- **Sửa** tách quyền khỏi mức chi tiết như web, dùng chung màn xin đồng ý với chat và đồng bộ nội dung thông báo VI/EN. Kiểm thử lần đầu bật và trường hợp lưu mức ngày thất bại.

### PLT-02 — Sau khi xóa lịch sử, app còn có thể hiển thị số điện và tiền cũ

- **Web** gọi `refresh()` sau DELETE. Energy và Billing đọc theo request, nên quay đến các trang đó sẽ lấy lại dữ liệu. `W/features/privacy/actions.ts:55`, `W/features/privacy/actions.ts:66`, `W/features/energy/queries.ts:42`, `W/features/billing/queries.ts:15`.
- **App** báo đã xóa sau khi chỉ invalidate `privacy/kept`. Các cache Energy/Billing đã mở trước đó có thể vẫn còn fresh theo `staleTime` 30 giây và hiện dữ liệu vừa xóa hoặc hóa đơn trước khi tính lại. Backend xóa cả dữ liệu dẫn xuất. `A/src/screens/settings/privacy.tsx:174`, `A/src/features/privacy/hooks/use-privacy-actions.ts:29`, `A/src/features/energy/queries.ts:7`, `A/src/features/billing/queries.ts:5`, `A/src/lib/query-client.ts:11`, `B/services/core/app/modules/home/services/home.py:82`.
- **Sửa** invalidate cả dữ liệu điện và hóa đơn phụ thuộc vào lịch sử của nhà hiện tại sau khi DELETE thành công. Kiểm thử xóa rồi quay ngay về màn đã có cache.

## SHOULD

### PLT-03 — Phiên có thể vẫn hiện đăng nhập sau khi API từ chối token mới

- **Web** làm mới ở proxy. Khi FastAPI trả `401` cho token đang có, web kết thúc phiên và chuyển về đăng nhập. `W/proxy.ts:47`, `W/lib/http.ts:75`, `W/lib/http.ts:102`.
- **App** hợp lý khi thử refresh và gửi lại một lần. Nếu lần gửi lại vẫn `401`, callback gọi thêm một refresh và thoát sớm ngay khi Keycloak cấp được token. Nếu Keycloak vẫn cấp token trong lúc FastAPI tiếp tục từ chối, request lỗi và app vẫn ở vùng đăng nhập. `A/src/lib/http.ts:123`, `A/src/lib/http.ts:138`, `A/src/lib/session.ts:84`, `A/src/lib/session.ts:137`.
- **Sửa** phân biệt trường hợp FastAPI đã từ chối token mới với trường hợp chưa lấy được token do lỗi mạng. Kết thúc phiên ở nhánh từ chối đã xác nhận, giữ hành vi offline hiện có.

### PLT-04 — Nhật ký gửi ra ngoài mất ngữ nghĩa của các dòng

- **Web** nhóm theo ngày Việt Nam, bên nhận, loại dữ liệu và mức chi tiết. Dịch bên nhận và loại dữ liệu, đồng thời hiện mức ngày/giờ nếu có. `W/features/privacy/schemas.ts:99`, `S/privacy/_components/sent-outside.tsx:161`, `S/privacy/_components/sent-outside.tsx:190`, `W/features/copilot/sent.ts:9`.
- **App** nhóm đúng nhưng render mã bên nhận, dữ liệu thô và bỏ `detail`. Hai nhóm chỉ khác mức ngày/giờ có thể hiện giống nhau. App đã có nhãn tương ứng trong nhóm Wappi. `A/src/features/privacy/schemas.ts:89`, `A/src/screens/settings/privacy-data.tsx:49`, `A/src/i18n/locales/areas/wappi.vi.json:104`, `A/src/i18n/locales/areas/wappi.en.json:104`.
- **Sửa** dùng lại mapping nhãn và hiện mức chi tiết như web. Giữ cảnh báo nhật ký thiếu dịch vụ hiện có của app.

### PLT-05 — Trạng thái quyền riêng tư mặc định trước khi đủ dữ liệu

- **Web** đợi dữ liệu nhà, consent và nhật ký cho khối thông báo. Hiện khối lưu trữ khi có dữ liệu privacy, hiện hoặc giải thích quyền xóa theo `can_erase` backend. `S/privacy/page.tsx:30`, `S/privacy/page.tsx:59`, `S/privacy/_components/delete-data.tsx:15`.
- **App** sau khi consent về có thể hiện mức ngày, 0 bên nhận hoặc “chưa có dữ liệu” trong lúc các query khác còn tải hoặc lỗi. Với owner, `kept.data?.can_erase !== false` mở thao tác xóa ngay cả khi chưa đọc được quyền xóa. Backend vẫn kiểm tra quyền. `A/src/screens/settings/privacy.tsx:88`, `A/src/screens/settings/privacy.tsx:101`, `A/src/screens/settings/privacy.tsx:120`, `A/src/screens/settings/privacy.tsx:240`, `B/services/core/app/modules/home/routes/home.py:53`.
- **Sửa** hiện trạng thái riêng theo từng query. Chỉ mở xóa khi `can_erase === true`. Khi không có nhà, không suy ra mức Wappi là ngày.

### PLT-06 — Quyền riêng tư thiếu đường xóa toàn bộ hội thoại

- **Web** cho xóa toàn bộ hội thoại từ Privacy khi có nhà, kèm giải thích về bản sao đã gửi và xác nhận. `S/privacy/page.tsx:64`, `S/privacy/_components/delete-data.tsx:27`.
- **App** chỉ có xóa lịch sử điện ở Privacy. Xóa toàn bộ hội thoại nằm trong lịch sử Wappi, nên người tìm từ mục Quyền riêng tư không thấy cách thực hiện. `A/src/screens/settings/privacy.tsx:240`, `A/src/screens/wappi/conversation-sheet.tsx:208`, `A/src/screens/wappi/workspace.tsx:480`.
- **Sửa** thêm đường dẫn hoặc dùng lại luồng xác nhận xóa toàn bộ hiện có từ Privacy.

### PLT-07 — Quyền email có thể hiện sai trước khi đọc xong

- **Web** đợi cả preferences và consent trước khi render. Khi email tắt, web báo rõ các lựa chọn loại email chưa làm email được gửi. `S/notifications/page.tsx:17`, `S/notifications/notification-settings.tsx:81`.
- **App** chỉ chờ preferences, hiện email Off ngay cả khi consent đang tải, lỗi hoặc offline. Công tắc vẫn bấm được. Các lựa chọn loại thông báo không báo khi kênh email đang tắt. `A/src/screens/settings/notifications.tsx:55`, `A/src/screens/settings/notifications.tsx:80`, `A/src/screens/settings/notifications.tsx:140`, `A/src/screens/settings/notifications.tsx:199`.
- **Sửa** giữ trạng thái loading/lỗi riêng cho consent, khóa thao tác đến khi biết giá trị và nói rõ email là kênh riêng với push.

### PLT-08 — Công tắc thông báo có thể nhảy về giá trị cũ khi đang lưu

- **Web** công tắc chờ promise lưu riêng của nó, khóa thao tác lặp trong lúc chờ và hoàn tác nếu lưu lỗi. `S/notifications/notification-settings.tsx:92`, `wattprint-nextjs/packages/ui/src/components/hairline/switch.tsx:55`.
- **App** chỉ khóa theo guest. Hai PATCH gần nhau dùng chung snapshot toàn bộ preferences. Một response hoặc rollback có thể ghi đè trạng thái lạc quan của PATCH kia trước khi refetch sửa lại. `A/src/screens/settings/notifications.tsx:82`, `A/src/screens/settings/notifications.tsx:154`, `A/src/features/notifications/hooks/use-update-notification-preference.ts:14`.
- **Sửa** vô hiệu hóa các công tắc cùng cache trong khi một PATCH đang chờ lưu, hoặc hoàn tác theo đúng trường nếu cần giữ thao tác song song.

### PLT-09 — Đổi email thiếu thao tác gửi lại mã

- **Web** ở bước nhập mã có `onResend`, gọi lại yêu cầu mã và xử lý step-up nếu backend yêu cầu. `S/account/email-row.tsx:59`, `S/account/email-row.tsx:92`, `S/account/email-row.tsx:184`.
- **App** ở bước nhập mã chỉ có xác nhận hoặc đóng sheet. Người chưa nhận thư phải mở lại luồng và nhập lại email. `A/src/screens/settings/email-sheet.tsx:55`, `A/src/screens/settings/email-sheet.tsx:164`, `A/src/screens/settings/email-sheet.tsx:184`.
- **Sửa** gọi lại `sendCodeWithToken` với email đang chờ và giữ cách xử lý step-up hiện có.

### PLT-10 — Cảnh báo còn phiên đăng nhập khác biến mất sau snackbar

- **Web** khi đổi email hoặc mật khẩu thành công nhưng `sessions_revoked=false`, giữ cảnh báo trên trang với thao tác xử lý phiên. `S/account/email-row.tsx:100`, `S/account/password-row.tsx:61`, `S/account/sessions-warning.tsx:14`.
- **App** hiện snackbar rồi đóng sheet. Khi snackbar hết, người dùng chỉ còn mục Sessions chung và không thấy cảnh báo gắn với lần đổi vừa rồi. `A/src/screens/settings/email-sheet.tsx:98`, `A/src/screens/settings/password-sheet.tsx:48`, `A/src/screens/settings/account.tsx:334`.
- **Sửa** giữ cảnh báo trên màn Account và dẫn đến Sessions cho trường hợp `sessions_revoked=false`.

### PLT-11 — Xóa tài khoản bị chặn vì còn thành viên thiếu đường xử lý trực tiếp

- **Web** ánh xạ `home_has_members` sang cờ `household` và hiện liên kết quản lý thành viên bên cạnh lỗi. `W/features/auth/actions.ts:120`, `S/account/delete-account-row.tsx:34`, `S/account/delete-account-row.tsx:50`.
- **App** dịch cùng mã lỗi rồi hiện snackbar. Quản lý thành viên có trong cài đặt Nhà nhưng lỗi không dẫn đến đó. `A/src/features/profile/delete-account-error.ts:3`, `A/src/screens/settings/account.tsx:163`, `A/src/screens/settings/home.tsx:284`.
- **Sửa** giữ lỗi cạnh thao tác và mở cài đặt Nhà với vai trò chủ nhà.

### PLT-12 — Xuất dữ liệu có thể thiếu phần lưu trữ nếu nhà đổi giữa hai lượt đọc

- **Web** sau khi đọc được `home` yêu cầu `/homes/current/privacy` thành công, nếu lỗi thì trả về trang Privacy với báo lỗi xuất. `W/features/privacy/server.ts:21`, `W/features/privacy/server.ts:99`, `W/features/privacy/server.ts:116`, `W/app/dashboard/settings/privacy/export/route.ts:12`.
- **App** dùng `fetchHomePrivacy()` có fallback `404 home_not_found → null` dành cho màn Privacy. Nếu lúc đọc `home` có nhà, rồi backend trả `home_not_found` ở lượt đọc `kept`, app vẫn có thể xuất `home` cùng `kept: null`. Trường hợp thấy rõ ở viewer vì không có request `household` để dừng export. `A/src/features/privacy/export.ts:15`, `A/src/features/privacy/api.ts:40`, `A/src/lib/errors.ts:57`.
- **Sửa** chỉ cho phép `kept: null` khi lượt đầu xác định không có nhà. Nếu đã có nhà và lượt sau lỗi, báo lỗi xuất như web.

## MINOR

### PLT-13 — Mã đã hết lượt vẫn hiện “còn 0 lần”

- **Web** khi `code_invalid` có `attempts_left: 0`, dùng câu yêu cầu gửi mã mới. **App** nội suy 0 vào mẫu mã sai và số lượt còn lại. **Sửa** dùng chung quy tắc `số dương / bằng 0 / thiếu trường` và bổ sung câu VI/EN. `W/features/auth/account.ts:76`, `W/messages/vi/auth.json:87`, `A/src/features/profile/step-up-error.ts:29`, `A/src/i18n/locales/areas/account.vi.json:107`, `A/src/i18n/locales/areas/account.en.json:107`.

### PLT-14 — Thời gian ở Privacy chưa dùng định dạng theo ngôn ngữ

- **Web** định dạng ngày của outbound, dữ liệu cũ nhất và mốc đã xóa theo locale. **App** nội suy chuỗi ISO `YYYY-MM-DD` trực tiếp cho các mục này. **Sửa** dùng `formatVnDayLabel(..., locale, { dateStyle: 'medium' })` nhưng giữ ISO khi gọi API. `S/privacy/_components/sent-outside.tsx:190`, `W/features/privacy/components/kept.tsx:10`, `A/src/screens/settings/privacy-data.tsx:49`, `A/src/screens/settings/privacy-data.tsx:95`, `A/src/screens/settings/privacy-data.tsx:113`, `A/src/lib/format.ts:52`.

### PLT-15 — Ngôn ngữ mặc định khác trên thiết bị mới

- **Web** mặc định VI theo URL và không đoán từ ngôn ngữ thiết bị. **App** ưu tiên lựa chọn đã lưu, rồi ngôn ngữ thiết bị, mặc định EN nếu không hỗ trợ. Điều này cũng đổi `ui_locales` gửi Keycloak. **Sửa** nếu yêu cầu cùng mặc định, rơi về VI khi chưa có lựa chọn. `W/i18n/routing.ts:8`, `W/features/auth/start-sign-in.ts:24`, `A/src/i18n/index.ts:38`, `A/src/i18n/index.ts:49`, `A/src/lib/auth-client.ts:55`.

### PLT-16 — Form mật khẩu thêm xác nhận và báo sai lý do khi quá dài

- **Web** nhập một lần và kiểm `1..256` ký tự ở action. **App** giữ cùng giới hạn nhưng bắt nhập lại. Nhánh sai độ dài dùng cùng khóa `required`, nên trên 256 ký tự cũng bị báo như bỏ trống. **Sửa** dùng chung schema và thông điệp vô hiệu, thống nhất yêu cầu nhập lại nếu cần parity. `W/features/auth/schemas.ts:93`, `W/features/auth/account-actions.ts:167`, `S/account/password-row.tsx:124`, `A/src/features/profile/schemas.ts:62`, `A/src/screens/settings/password-sheet.tsx:71`.

### PLT-17 — Mốc thời gian phiên cũ hiện khác web

- **Web** chuyển phiên đã lâu sang ngày lịch. **App** khi có `Intl.RelativeTimeFormat` tiếp tục hiện số ngày tương đối cho mọi mốc cũ. **Sửa** dùng chung ngưỡng đổi sang ngày lịch và format locale. `S/account/sessions-row.tsx:111`, `wattprint-nextjs/packages/ui/src/components/hairline/relative-time.tsx:51`, `A/src/screens/settings/sessions.tsx:25`.

## Các phần đã khớp

- **Đăng nhập** dùng Keycloak, Google qua `kc_idp_hint`, chuyển ngôn ngữ cho IdP. Email trên app thêm `login_hint` và bắt nhập trước. Web dùng thẳng trang Keycloak, app buộc prompt đăng nhập mới. `W/features/auth/actions.ts:26`, `W/features/auth/start-sign-in.ts:18`, `wattprint-nextjs/packages/auth/src/keycloak/oidc.ts:65`, `A/src/lib/auth-client.ts:55`, `A/src/screens/auth/sign-in.tsx:81`.
- **Quên mật khẩu** cùng POST `{ email }`, email trim và tối đa 320, mã 429/`rate_limited` có lời nhắc riêng. Web lấy IP gốc qua proxy, app gửi trực tiếp. `W/features/auth/schemas.ts:100`, `W/features/auth/actions.ts:140`, `W/features/auth/server.ts:176`, `A/src/features/profile/schemas.ts:60`, `A/src/features/auth/hooks/use-forgot-password.ts:8`, `A/src/screens/auth/forgot-password.tsx:22`.
- **Demo** cùng danh sách `/demo/homes` và luồng xem cho tài khoản đang đăng nhập. Guest dùng endpoint cấp phiên riêng theo client, mở nhà read-only. `W/features/auth/server.ts:24`, `W/features/auth/server.ts:191`, `A/src/features/household/api.ts:63`, `A/src/lib/auth-service.ts:202`.
- **Refresh và sign-out bình thường** đều làm mới trước hạn và dùng chung kết quả refresh đang chạy, giữ phiên khi chưa xác định được do lỗi mạng, dọn phiên local khi đăng xuất. Web kết thúc browser SSO qua redirect, app thu hồi refresh token và dọn cache, push Android. `wattprint-nextjs/packages/auth/src/keycloak/proxy.ts:52`, `wattprint-nextjs/packages/auth/src/keycloak/proxy.ts:111`, `W/features/auth/actions.ts:162`, `A/src/lib/auth-token.ts:36`, `A/src/lib/auth-service.ts:303`, `A/src/lib/auth-service.ts:360`, `A/src/lib/session.ts:33`.
- **Đổi tên và đổi email** cùng PATCH `{ full_name }`, POST `{ new_email }` và POST `{ code }`. Tên trim 1–255, email trim tối đa 320, mã sáu chữ số. App chặn thêm email trùng khi so không phân biệt hoa thường. `W/features/auth/server.ts:40`, `W/features/auth/server.ts:111`, `W/features/auth/schemas.ts:85`, `A/src/features/profile/api.ts:27`, `A/src/features/profile/api.ts:71`, `A/src/features/profile/schemas.ts:59`, `A/src/screens/settings/email-sheet.tsx:71`.
- **Xác minh, mật khẩu, Google, 2FA, phiên khác** cùng đường dẫn và payload cho gửi/xác minh mã, `X-Step-Up`, cập nhật mật khẩu, hủy Google/2FA và thu hồi phiên. Cả hai làm mới dữ liệu account hoặc session liên quan. Web có thêm validate runtime proof header và session ID ở server action. `W/features/auth/server.ts:51`, `W/features/auth/server.ts:69`, `W/features/auth/schemas.ts:102`, `W/features/auth/account-actions.ts:188`, `A/src/features/profile/api.ts:34`, `A/src/features/profile/hooks/use-account-mutations.ts:46`, `A/src/screens/settings/step-up-sheet.tsx:44`.
- **Xóa tài khoản** dùng DELETE `/users/me`, có step-up, 204/202 đều về đăng nhập. Hai bên nhận `home_has_members`, `account_deleting`, `account_delete_unavailable` và giữ phiên khi backend từ chối. `W/features/auth/actions.ts:99`, `W/features/auth/server.ts:155`, `A/src/features/profile/api.ts:101`, `A/src/features/profile/hooks/use-delete-account.ts:6`, `A/src/features/profile/delete-account-error.ts:3`.
- **Consent và công tắc thông báo** cùng GET/PUT consent theo purpose, GET/PATCH ba preference boolean `notify_anomaly`, `notify_tier`, `weekly_summary`. Đều dùng consent email riêng. App dùng cache consent chung với Wappi, có inbox/mark-read và đăng ký push Android riêng, không có màn web tương ứng. `W/features/copilot/server.ts:81`, `W/features/home/server.ts:29`, `S/notifications/notification-settings.tsx:20`, `A/src/features/privacy/api.ts:17`, `A/src/features/privacy/hooks/use-privacy-actions.ts:8`, `A/src/features/notifications/api.ts:12`, `A/src/lib/session.ts:161`.
- **Xuất JSON** cùng bảy nhóm dữ liệu, chặn xuất nếu thiếu dịch vụ outbound, không đọc household cho viewer. Schema ID khác ở dữ liệu ngoài hợp đồng: `uuid` web, `string` app. `W/features/privacy/server.ts:90`, `W/features/privacy/schemas.ts:68`, `A/src/features/privacy/export.ts:16`, `A/src/features/privacy/schemas.ts:56`.
- **Xóa lịch sử và nhóm outbound** cùng DELETE `history` bỏ `before` khi xóa hết, cutoff theo ngày Việt Nam, ngày/mức/loại/bên nhận cùng khóa nhóm và giữ thứ tự API. Web validate ISO ở action, app validate và chặn ngày tương lai trên màn. `W/features/privacy/server.ts:48`, `W/features/privacy/actions.ts:59`, `W/features/privacy/components/erase-history.tsx:28`, `W/features/privacy/schemas.ts:103`, `A/src/features/privacy/api.ts:53`, `A/src/screens/settings/privacy.tsx:48`, `A/src/features/privacy/schemas.ts:89`.
- **Household** cả hai cho owner mời, sửa quyền chi tiết và bỏ thành viên, member rời nhà, viewer không quản lý nhà. `S/page.tsx:36`, `W/features/privacy/actions.ts:70`, `A/src/screens/settings/home.tsx:115`, `A/src/screens/settings/home.tsx:323`, `A/src/screens/settings/home.tsx:351`.
- **Mã lỗi và thiếu dữ liệu** cùng đọc `body.code` kiểu string và chỉ coi `404 home_not_found` là không có nhà. Web fallback HTTP status nếu `detail` là mảng. App ghép `msg` của lỗi 422, tách `NetworkError` và `ContractError`, nên lỗi lạ có thể hiện khác. `W/lib/errors.ts:35`, `W/lib/http.ts:78`, `A/src/lib/errors.ts:6`, `A/src/lib/errors.ts:45`, `A/src/lib/http.ts:227`.
- **Số, tiền đầy đủ và mốc ngày** đều dùng Intl theo locale và VND không chữ số lẻ. Nhóm theo ngày Việt Nam của hai bên cùng UTC+7. App có helper riêng cho tiền rút gọn, chỉ so số đầy đủ ở phần nền tảng. `W/features/billing/components/bill-overview.tsx:16`, `W/lib/time.ts:4`, `A/src/lib/format.ts:2`, `A/src/lib/format.ts:33`.

## Cache và kiểm tra

- Web đọc account/sessions theo request và làm mới sau mutation. DAL giữ cache session riêng 300 giây stale/revalidate. App cache theo `profile`, `privacy`, `notifications`; 30 giây stale, tối đa hai lần retry lỗi mạng/5xx, không retry mutation, dùng AppState và trạng thái kết nối để refetch. Inbox được invalidate khi có push. Không thấy polling/SSE cho các màn cài đặt đã so. `W/features/auth/queries.ts:34`, `W/lib/dal.ts:24`, `A/src/lib/query-client.ts:5`, `A/src/lib/online-manager.ts:5`, `A/src/hooks/use-app-state-focus.ts:5`, `A/src/screens/app-header/push-notifications.tsx:63`.
- Kiểm bằng Node cho thấy tập khóa VI/EN trong từng catalog đã so trùng nhau (app auth/account/notifications/privacy/wappi, web auth/privacy/copilot). Các thiếu hụt chức năng được ghi ở PLT-01, PLT-04 và PLT-13. Mẫu `1.234.567,5` VND làm tròn thành `1.234.568 ₫` ở VI và `₫1,234,568` ở EN. Mẫu `2026-12-11T18:00Z` rơi vào ngày 12/12 theo múi giờ Việt Nam.
- Chưa chạy thiết bị, backend trực tiếp, hoặc build/test nặng. Khác biệt về thời điểm response và cache là kết luận từ mã nguồn.
