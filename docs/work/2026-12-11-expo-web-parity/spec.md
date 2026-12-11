# Spec: khoảng cách giữa app Expo và web, backend (2026-12-11)

Intent: `intent.md`. Plan: `plan.md`. Nguồn: code của web `49a211e`, FastAPI `a96b1c8`, Expo `f118161`. Thay thế
`docs/work/2026-12-05-mobile-full-mock/spec.md` (bảng màn §4 của file đó chỉ còn để tham khảo bố cục).

## 1. Kết luận

| Câu hỏi | Trả lời |
| --- | --- |
| Thay đổi mới có làm hỏng phần đã nối API không? | Không thấy. Field mà các schema auth, hộ, quyền riêng tư, thông báo, hoá đơn, thiết bị đang đọc đều có trong OpenAPI mới nhất (so tên field, chưa gọi thử server) |
| Phần mock có dùng lại được không? | Chỉ phần giao diện. Schema mock của cảnh báo, kế hoạch, Wappi, năng lượng khác hẳn API thật, phải viết lại |
| Còn thiếu bao nhiêu? | 3 tab giữ chỗ, và các miền cảnh báo, kế hoạch, thống kê, Wappi thật, giọng nói |

## 2. Thay đổi mới ảnh hưởng đến plan

| Thay đổi | Ảnh hưởng đến app |
| --- | --- |
| Web có voice: ghi âm, đọc từng câu, chế độ rảnh tay (`7da89c0`) | Plan cũ loại voice vì web tạm ngưng. Nay phải làm |
| Một đồng ý `wappi` cho cả chat và giọng | Chỉ hỏi `wappi`. Không thêm công tắc `voice` (backend không kiểm) |
| `GET /insights/alerts` phân trang, trả `X-Total-Count` | Đọc header bằng `onResponse` đã có trong `src/lib/http.ts` |
| Phiên khách trên nhà demo chỉ đọc (`home_read_only`) | Chỉ ẩn thao tác backend chặn: đã xem và phản hồi cảnh báo, tạo và huỷ theo dõi, sửa nhà, xoá lịch sử. Khách vẫn tạo, dừng kế hoạch và dùng Wappi |
| Tham gia nhà dở dang: `energy_unavailable`, `energy_timeout` | Coi là đã vào nhà |
| Gateway chặn `/openapi.json` | Lấy hợp đồng từ `wattprint-fastapi/docs/course/soa/api/` |
| `POST /copilot/voice/speak` rơi vào route timeout 30 s của Envoy | Lỗi backend, sửa ở giai đoạn 0 |

## 3. Schema mock so với API thật

| Miền | Mock trong app | API thật |
| --- | --- | --- |
| Cảnh báo | 3 `kind`, có `title`, `seen`, feedback up/down | 12 `kind`, `severity`, `status`, chữ dựng từ `payload`, feedback `useful`/`not_anomaly` |
| Watch | `label`, 2 trạng thái | 10 `metric`, `op`, `threshold`, `unit`, 5 trạng thái, `repeat`, `ends_at` |
| Kế hoạch | `suggestions`, `running`, `weeks` | `PlanRead{actions, days, status}`; gợi ý do client tính (web features/plan/math.ts) |
| Wappi | 14 loại widget tự đặt | SSE `meta`/`step`/`token`/`done`/`error`; 10 loại widget, gồm `chart` của text2sql |
| Thống kê | `series`, `peers`, `standby` dựng sẵn | `/energy/series` trả điểm thô; `/insights/cohort` trả phân vị; điện chờ, phòng, so kỳ do client tính |
| Thiết bị chi tiết | 30 ngày, công suất 24 h | `DeviceDetail{days, power, cycles, tip, typical_w, home_share, ...}` |

## 4. Bảng parity

Trạng thái: **xong** (API thật, có màn), **một phần**, **chưa**. Cột GĐ là giai đoạn trong `plan.md`.
Soát lại với web ngày 2026-12-11 (GĐ 8): mọi endpoint và server action web gọi đều có trên app; cột App phản ánh lúc đó.


| Miền | Khả năng của web | App | GĐ |
| --- | --- | --- | --- |
| Tài khoản | Đăng nhập, Google, khách demo, đăng xuất, trang Keycloak, xoá tài khoản | xong | |
| Hộ | Mã mời, hồ sơ nhà, tỉnh, thành viên, mức dữ liệu, gỡ, rời, nhà demo | xong | |
| Hộ | Tìm thành viên | xong | 8 |
| Hộ | Lỗi tham gia dở dang (`energy_unavailable`, `energy_timeout`) | xong | 8 |
| Riêng tư | Đồng ý Wappi, mức AI, nhật ký gửi ra, dữ liệu đang giữ, xoá lịch sử, xuất JSON, cách AI dùng dữ liệu | xong | |
| Riêng tư | Xoá toàn bộ hội thoại | xong | 6 |
| Thông báo | Đồng ý email, 3 công tắc tự cảnh báo | xong | |
| Tổng quan | Hoá đơn tạm tính, bậc giá | xong | |
| Tổng quan | Mức thường ngày (`GET /expected?from&to`), cơ cấu thiết bị, đang bật | xong | 5 |
| Tổng quan | 5 cảnh báo gần nhất, dòng thời gian hoạt động, thời tiết | xong | 5 |
| Tiền | Hoá đơn kỳ này, bậc, VAT | xong | 1 |
| Tiền | Dự báo cuối kỳ: khoảng, độ tin cậy, lý do thay đổi | xong | 1 |
| Tiền | Các kỳ trước | xong | 1 |
| Tiền | Dự báo theo thiết bị | xong | 1 |
| Thiết bị | Danh sách | xong | 2 |
| Thiết bị | Chi tiết: số liệu, theo ngày, lượt chạy, công suất 24 h, dự báo 7 ngày | xong | 2 |
| Thiết bị | Bất thường và phản hồi, hẹn cảnh báo theo thiết bị | xong | 3 |
| Cảnh báo | Danh sách phân trang, đánh dấu đã xem, phản hồi | xong | 3 |
| Cảnh báo | Thêm cảnh báo theo mẫu, danh sách theo dõi, huỷ | xong | 3 |
| Thống kê | Công suất theo khoảng, dự báo, theo phòng, theo ngày, tuần, kỳ | xong | 4 |
| Thống kê | So hộ tương tự, điện chờ | xong | 4 |
| Kế hoạch | Tạo (1–3 việc, ngày bắt đầu), đang chạy, dừng, lịch sử, chi tiết | xong | 5 |
| Wappi | Giao diện hội thoại, lịch sử, tìm, đổi tên, ghim, xoá, đánh giá | xong | 6 |
| Wappi | Chat thật qua SSE, các bước, widget, nguồn, đồng ý, chặn thông tin cá nhân | xong | 6 |
| Wappi | Danh sách dữ liệu đã gửi ra ngoài dưới mỗi câu trả lời | xong | 6 |
| Wappi | Widget theo dõi trong hội thoại cũ báo đã kết thúc (`GET /insights/watches`) | xong | 6 |
| Wappi | Đọc câu trả lời, ghi âm thành chữ, đọc trực tiếp, rảnh tay | xong | 7 |

## 4b. Khác web: thông báo trên điện thoại

| Yêu cầu | Nội dung |
| --- | --- |
| N1 | Mọi thông báo backend đang gửi email (cảnh báo bất thường, sắp sang bậc, theo dõi chạm ngưỡng, tóm tắt tuần) đến app dưới dạng thông báo của điện thoại |
| N2 | Màn danh sách thông báo: mới nhất trước, đã đọc hay chưa, bấm vào mở đúng màn |
| N3 | Công tắc thông báo trên app điều khiển thông báo điện thoại; email của web giữ nguyên |
| N4 | Đăng xuất và xoá tài khoản gỡ đăng ký thiết bị, máy không còn nhận thông báo của người cũ |

Cần thêm ở backend: đăng ký thiết bị, kênh gửi cho điện thoại trong service `notification` (bảng `tb_notification` hiện chỉ có
`email`, `telegram`). Cách gửi và quyết định: `decisions.md`.

## 5. Không đưa lên app

| Web | Lý do |
| --- | --- |
| Landing, điều khoản, quyền riêng tư | Mở URL web bằng trình duyệt |
| Trang đăng ký, đặt lại mật khẩu, 2FA | Keycloak, mở bằng trình duyệt hệ thống |
| Sidebar, panel Wappi bên cạnh và nhãn "đang xem" | Bố cục desktop |
| Nút thiết bị trước, sau | Danh sách thay thế |
| Quản trị text2sql | Web cũng không có màn |
| `POST /notifications/test` | Chỉ dùng để kiểm thử |
| `GET /energy/stream` | Web không dùng |

## 6. Quyết định

| Quyết định | Lý do |
| --- | --- |
| Parity theo hành vi và dữ liệu của web, bố cục theo design system của app | `docs/design-system/DESIGN.md`; điện thoại không chép bố cục desktop |
| Công thức client (kế hoạch, mẫu cảnh báo, phòng, điện chờ, so hộ) chép từ web, kèm test của web | Hai client phải ra cùng một số |
| Mỗi miền: schema theo OpenAPI, mapping, rồi màn; xoá mock của miền đó trong cùng giai đoạn | Không để hai nguồn dữ liệu |
| SSE dùng `expo/fetch` | Không thêm thư viện. Kiểm lại khả năng stream trên máy ở giai đoạn 0 |
| Âm thanh dùng `expo-audio` | Gói của SDK. Kiểm định dạng ghi (mp4) và phát MP3 ở giai đoạn 7 |
| Theo `detail: 'daily'` và `role: 'viewer'` đúng như web | Quy tắc quyền riêng tư |

## 7. Areas of concern

| Điểm | Xử lý |
| --- | --- |
| Kiểm tra mới ở mức tên field, chưa chạy với server | Mỗi giai đoạn chạy thử với stack local và tài khoản demo |
| Màn chưa có mock thiết kế: kỳ trước, bản ghi kế hoạch, so hộ, điện chờ, phòng, thời tiết, widget, rảnh tay | Dựng bằng khối có sẵn, xem ảnh chụp rồi chỉnh |
| `AGENTS.md` yêu cầu kiểm trên Pixel 8a | Dùng emulator trong lúc làm; kiểm điện thoại ở giai đoạn 8 nếu máy được cắm |
| Google sign-in và đổi 2FA cần tài khoản thật | Ghi rõ là chưa kiểm nếu không có tài khoản |
| Quyền theo backend | Mọi thành viên, kể cả khách demo, tạo kế hoạch; chỉ người tạo theo dõi mới huỷ được |
