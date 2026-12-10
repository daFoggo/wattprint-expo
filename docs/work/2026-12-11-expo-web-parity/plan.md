# Expo web parity: lộ trình

> Chia theo hệ con (`superpowers:writing-plans`, Scope Check): file này là lộ trình. Đầu mỗi giai đoạn viết
> `gdN-<tên>.md` cùng thư mục với từng task, chữ ký và test, rồi build inline.

**Goal:** mọi dòng "chưa" và "một phần" ở `spec.md` §4 thành "xong", không còn mock.

**Architecture:** giữ feature slice hiện có: `<feature>/schemas.ts` (read schema theo OpenAPI và mapper),
`api.ts`, `queries.ts`, `hooks/`, màn ở `src/screens`, route ở `src/app`. Mẫu để chép: `src/features/billing`.

**Tech Stack:** Expo SDK 58, TanStack Query, Zod, Uniwind, gluestack v5, victory-native 42, react-native-svg.

**Spec:** `spec.md`.

## Global Constraints

| Ràng buộc | Giá trị |
| --- | --- |
| Quy tắc repo | `AGENTS.md`, `docs/*.md`, `.claude/rules/`, design guards |
| Gói mới | Chỉ qua `npx expo install`: `expo-audio` (GĐ 7), `expo-notifications` (GĐ 3b) |
| Chữ | Khoá i18n, `en` và `vi` cùng khoá |
| Số liệu | Không bịa; ước tính có "≈"; chưa đủ dữ liệu thì nói chưa đủ |
| Quyền | `daily` ẩn W và lượt chạy; `viewer` ẩn thao tác backend chặn (`spec.md` §2), vẫn tạo được kế hoạch |
| Test | Test đỏ trước cho logic mới và mọi lỗi |
| Commit | Local, sau mỗi giai đoạn. Không push |

## Review Focus

| Tình huống | Kỳ vọng |
| --- | --- |
| Nhà mới, dưới 7 ngày dữ liệu (`forecast_unavailable`) | Hiện số đã dùng, không hiện dự báo 0 đ |
| `kind` cảnh báo hoặc `kind` widget mà app chưa biết | Bỏ qua mục đó, không vỡ cả danh sách |
| Mất mạng giữa luồng SSE | Giữ phần đã nhận, báo lỗi, cho gửi lại |
| Đăng xuất hoặc đổi nhà khi đang stream hoặc đang phát tiếng | Huỷ, không ghi dữ liệu người cũ vào cache |
| Ranh giới ngày theo giờ Việt Nam | Gộp ngày như web, không theo giờ máy |

## Giai đoạn

Mỗi giai đoạn xong khi: `pnpm format:check && pnpm check` xanh; chạy trên emulator với stack local, có ảnh sáng
và tối; review `sdlc` (R1, tối đa hai vòng scoped); cập nhật docs liên quan; commit local.

| GĐ | Nội dung | Chính | Điều kiện nghiệm thu riêng |
| --- | --- | --- | --- |
| 0 | Nền | Backend: thêm `voice/speak` vào route stream của envoy/envoy.yaml. App: SSE parser (chép web features/copilot/stream.ts) trên `expo/fetch`; thêm vào `createApiClient` chế độ stream và body thô (token, refresh khi 401, abort, không timeout tổng) cho SSE, ghi âm và MP3, có test; helper ngày giờ Việt Nam; dựng stack local; sửa test làm Jest báo "worker process has failed to exit gracefully" (`--detectOpenHandles`) | `speak` dài hơn 30 s không bị cắt; app đọc được một luồng SSE thật |
| 1 | Tiền | Tab Tiền, hoá đơn, kỳ trước, dự báo (khoảng, tin cậy, lý do), dự báo theo thiết bị | Số khớp web cùng tài khoản |
| 2 | Thiết bị | Tab Thiết bị, chi tiết (`days`, `power`, `cycles`, `tip`, dự báo 7 ngày) | Thiết bị 404 có màn riêng; `daily` không có lượt chạy |
| 3 | Cảnh báo | Hộp cảnh báo phân trang, đã xem, phản hồi; thêm theo mẫu (chép templates.ts, sources.ts); theo dõi và huỷ; công tắc tự cảnh báo; phần cảnh báo trong chi tiết thiết bị | Đủ 12 `kind` và 8 mã lỗi khi lưu |
| 4 | Thống kê | Tab Thống kê: công suất, ngày, tuần, kỳ, phòng, điện chờ, so hộ (chép days.ts, rooms.ts, cohort.ts) | Test mang từ web ra cùng số |
| 5 | Kế hoạch và Tổng quan | Kế hoạch (chép math.ts): tạo, chạy, dừng, lịch sử, chi tiết. Đang dùng: mức thường ngày, cơ cấu thiết bị, cảnh báo gần nhất, hoạt động, thời tiết | Kế hoạch tạo trên app hiện đúng trên web |
| 6 | Wappi chữ | Chat SSE, bước, 10 loại widget, nguồn, dữ liệu đã gửi ra, trạng thái theo dõi đã kết thúc, hội thoại, xoá tất cả, đánh giá, đồng ý `wappi`, chặn thông tin cá nhân (chép privacy.ts) | Hỏi đủ 7 chủ đề gợi ý (thiết bị, hoá đơn, dự báo, thời tiết, kế hoạch, so hộ, điện chờ) ra widget như web |
| 7 | Wappi giọng | `expo-audio`; ghi âm, đọc câu trả lời, đọc từng câu (chép live-speech.ts), rảnh tay (im 700 ms kết thúc lượt, 15 s chờ bấm) | Chạy được trên bản native build mới |
| 3b | Thông báo điện thoại | Backend: đăng ký thiết bị, kênh gửi, trạng thái đã đọc. App: xin quyền, đăng ký, nhận, mở đúng màn, màn danh sách thông báo | N1 đến N4 của `spec.md`; test cả backend lẫn app |
| 8 | Hoàn thiện | Tìm thành viên; lỗi tham gia dở dang; xoá mock, `lib/mock.ts`, `coming-soon`, component chết trong `docs/debt.md`; docs; kiểm Pixel 8a; đối chiếu lại bảng §4 với web mới nhất | `grep` không còn `mockResponse`; bảng §4 toàn "xong" |

Thứ tự bắt buộc: 0 trước 3, 6, 7. Giai đoạn 3 trước phần cảnh báo của 2 và 5. Còn lại theo số.

## Rủi ro

| Rủi ro | Cách xử lý |
| --- | --- |
| Hợp đồng backend đổi trong lúc làm | Đầu mỗi giai đoạn `git log` hai repo kia và đọc lại OpenAPI của miền đó |
| `expo/fetch` không stream đúng trên Android | Phát hiện ở giai đoạn 0, trước khi các miền khác phụ thuộc |
| Native rebuild vì `expo-audio` | Gộp vào đầu giai đoạn 7 |
