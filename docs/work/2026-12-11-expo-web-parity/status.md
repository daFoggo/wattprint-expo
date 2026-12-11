# Trạng thái chạy (đọc file này đầu tiên sau compact)

Cách làm: `D:\Dev_Projects\project-wattprint\CLAUDE.md`. Người dùng ngủ từ đêm 2026-12-11: chạy đến hết, không hỏi,
commit local theo giai đoạn, không push. Plan: `plan.md`. Spec: `spec.md`. Quyết định: `decisions.md`.

| GĐ | Trạng thái |
| --- | --- |
| Plan và spec | xong (`7dba7d1`), đã thêm thông báo điện thoại |
| 0 Nền | đang làm |
| 1 Tiền, 2 Thiết bị, 3 Cảnh báo, 3b Thông báo, 4 Thống kê, 5 Kế hoạch và Tổng quan, 6 Wappi, 7 Giọng, 8 Hoàn thiện | chưa |

Base review của code: `7dba7d1` (expo), `a96b1c8` (fastapi).

FCM: project `wattprint`, xác thực ADC, không có file khoá (decisions.md D4). Người dùng còn một lệnh `gcloud auth
application-default login` (ghi trong D4).

## FCM đổi tài khoản (2026-12-11, đêm)

- Dự án Firebase mới: `wattprint-8de4f` (tài khoản accpgrnay2). Thay `wattprint` ở D4 và FCM_PROJECT_ID. Đã tạo 3 app Android, tải `google-services.json`.
- ADC đã đăng nhập, quota project `wattprint-8de4f`; dry run `validate_only` trả 200. Không cần service account hay khoá.
- Hai worker bị đóng nhầm, đã chạy lại: backend ctx_372fae3f094f, GĐ 0 ctx_30d643cb3265.
- Người dùng cấp toàn quyền (2026-12-11, đêm): migration và lệnh docker local không cần hỏi duyệt. Push/deploy chưa làm vì mục tiêu không cần.
- Xong: GĐ 0 (expo c695dd4, R1 + R2 ship), backend thông báo đẩy (fastapi c86cb0c, R1 + R2 ship). Đang chạy: worker component dùng chung (ctx_34f050fea9c5, brief-shared.md); đã đăng ký sẵn area i18n money, devices, stats (chưa commit). Tiếp: GĐ 1, 2, 4 song song, rồi 3, 5, 6, 7, 3b (app), 8. Nghiệm thu emulator của GĐ 0 (SSE thật, voice quá 30 s) làm cùng GĐ 1.
- Review R1: Thống kê (must 2, should 4) và Thiết bị (must 1, should 2) đang được worker sửa. Còn lại sau khi worker xong: gộp 3 bản fetch `/billing/current` và `/billing/devices/forecast` (billing, devices, stats) về một chỗ dùng chung (Thiết bị R1 mục 2), rồi R2 scoped cho cả ba giai đoạn.
- agy hết quota (hồi lại khoảng 3h45 sau thời điểm này): worker mới dùng codex gpt-6.2-sol. Sửa lỗi Tiền đã chuyển sang codex.
- 03:35 R2 của GĐ 1, 2, 4 xong, đang R3. Brief GĐ 3 sẵn (`brief-gd3.md`), giao worker sau khi commit.
- Phải sửa trước khi xong (GĐ 8): tiền theo thiết bị và phòng chia `amount_total` của kỳ hoá đơn cho tổng `month_kwh` tính từ ngày 1 (`lib/pricing.ts`, web features/energy/queries.ts dòng 209). Sai khi ngày chốt kỳ khác 1. Sửa cả web và app: đơn giá = `amount_total / bill.kwh`.
- GĐ 1, 2, 4 đã commit (`eb58264`, R3 ship, 1011 test). GĐ 3 đang chạy: codex `ctx_f9d7dad7d4f7` (brief-gd3.md). Base review GĐ 3: `eb58264`.
- GĐ 3 R1: must 2, should 3, minor 5, đang sửa (brief-gd3-fix.md) cùng 6 lỗi thấy trên emulator. Snapshot R1 `829253b6ea377c3817026363b5b9b8544bf7f8a6`.
- Emulator (khách demo, stack local, Metro 11094 với env localhost) đã mở được Đang dùng, Tiền, Dự kiến, Thống kê và 4 màn con, Thiết bị, chi tiết, Cảnh báo; sáng và tối. Còn: luồng ghi bằng chủ nhà (mật khẩu demo ở docs/course/README.md).
- GĐ 3 commit `ad7fb66` (R1 + R2 ship, 1100 test; trên emulator đã kiểm đã xem, phản hồi, thêm và huỷ theo dõi bằng tài khoản test `wp.emulator.test@example.test`, thành viên `daily` của nhà mẫu). GĐ 5 đang chạy (brief-gd5.md), base review `ad7fb66`.
- GĐ 5 R1: should 2, minor 5; đang sửa (brief-gd5-fix.md). Snapshot R1 `fb044a924e37475251ad5d5302d1670de6468c84`.
- GĐ 5 commit `2cec8eb` (R2 ship, 1156 test; emulator: tạo, xem, dừng kế hoạch chạy). GĐ 6 đang chạy (brief-gd6.md), base review `2cec8eb`. Còn: 7, 3b, 8.
- GĐ 6 (Wappi chữ) xong, review đạt; emulator: SSE thật, đồng ý, widget, nguồn, lịch sử, chặn số điện thoại, chép, sáng và tối. App native đã build lại cho expo-clipboard. Tiếp: GĐ 7 (brief-gd7.md), rồi 3b, 8.
- GĐ 7 (Wappi giọng) xong, review đạt. Emulator: cấp quyền micro, ghi âm, backend nhận m4a 200, báo "chưa nghe được" khi im, rảnh tay nghe rồi hết giờ 15 s, đọc câu trả lời (GET speech 200, có trình phát). Chưa kiểm: nói thật vào micro (emulator chạy -no-audio), nghe tiếng ra loa. Tiếp: 3b (brief-gd3b.md), rồi 8.
- Người dùng (2026-12-11 sáng): làm xong giai đoạn đang chạy (3b sửa review, ctx_02ebbae8ec3e) thì DỪNG, ghi tiến độ vào docs. Không bắt đầu GĐ 8.

## Làm tiếp (2026-12-11)

GĐ 3b đã đóng và commit. Chưa kiểm trên máy: đăng xuất khi mất mạng, bấm thông báo khi app đã tắt hẳn, Pixel 8a.

Người dùng phản hồi UI (ưu tiên trước GĐ 8):

1. Tab bar: bỏ hiệu ứng thu thành một icon; thanh nổi hẳn, không có nền phía sau che nội dung.
2. UI phải đúng `docs/design-system/`; trang Đang dùng dùng bong bóng kiểu Sense (wattprint-fastapi/docs/references/sense/frames).
3. Wappi phải động như web (wattprint-nextjs/packages/ui-patterns/src/wappi.tsx).

Sau đó mới tới GĐ 8 (tìm thành viên, lỗi tham gia nhà một phần, xoá mock, đơn giá theo thiết bị, icon app, Expo Doctor, soát spec §4).

Dữ liệu thử trong stack local: tài khoản `wp.emulator.test@example.test` (thành viên `full` của REFIT House 2), mã mời `WPTEST01`, vài phản hồi cảnh báo, hội thoại Wappi, 3 dòng `tb_notification` thử.

## GĐ 8 (bắt đầu 2026-12-11, sau commit UI `b8bfe23`)

Lane M, base `b8bfe23`. Riêng đơn giá theo thiết bị (tiền, riskyPaths) là lane L với spec và plan riêng.
Chủ project: UI còn thô (nhất là cảnh báo), để sau; ưu tiên làm đủ tính năng; logic tham khảo web, code theo chuẩn Expo.

| Việc | Trạng thái |
| --- | --- |
| Tìm thành viên | xong (`ee46816`) |
| Lỗi tham gia dở dang | xong (`ee46816`) |
| Xoá mock, coming-soon, code chết | xong (`ee46816`) |
| Đơn giá theo thiết bị (web + app) | xong (app `ee46816`, web `3aff7b6`); web `pnpm check` đạt (414 test) |
| Icon app, splash, icon thông báo | xong, vẽ bằng `scripts/brand-icons.py` từ logo web |
| Expo Doctor | 20/20 sau khi nâng 7 gói lên bản SDK 58 yêu cầu |
| Soát bảng §4 với web mới nhất | xong: không thiếu endpoint hay action nào (spec §4) |
| R1 cho GĐ 8 | xong: app fix 1 (docs), web ship + 2 minor, đã sửa hết (`../2026-12-11-gd8-finish/review.md`, `../2026-12-11-price-per-kwh/review.md`) |

Emulator sau khi build lại native (react-native 0.88.2, screens 4.31):
- Icon app, splash tối: đúng logo web.
- Màn Thiết bị và Tiền: tổng tiền thiết bị khớp hoá đơn kỳ (383.076 đ, 171,9 kWh).
- Không có dòng `E` trong log JS.
- Lần mở đầu sau khi cài, app bị ANR do dev launcher (kotlin-reflect) chạy chậm khi chưa biên dịch trên x86.
  Sau `adb shell cmd package compile -m speed -f com.dafoggo.wattprint.dev` app mở trong 3,3 s. Lỗi này chỉ có ở bản dev.

Chưa kiểm: Pixel 8a, splash sáng, icon thông báo trên thông báo thật.

## Sau GĐ 8: góp ý giao diện của chủ project (2026-12-11)

| Việc | Trạng thái |
| --- | --- |
| Tab Thống kê và Tiền đổi chỗ; lịch sử Wappi bớt đỏ | xong (`5e3f5ef`) |
| Tiêu đề card, nhãn danh sách, badge chữ thường to hơn; avatar 48 dp; thời tiết thành pill màu theo trời | xong, R1 ship + 3 minor đã sửa (`37987fa`, `../2026-12-11-titles-weather/`) |
| `PreviewState` (ví dụ với số liệu mẫu khi chưa đủ dữ liệu) | component xong (`1b65d89`); áp vào màn: 2 Orca worker (agy gemini-4-neon-high) ở worktree `preview-stats`, `preview-money`, spec `../2026-12-11-preview-states/spec.md` |
| Lối vào kế hoạch: `PlanCard` trên Đang dùng | code + test xong, kiểm trên emulator, đang chờ R1 (`../2026-12-11-plan-entry/spec.md`) |
| Tài khoản native (Keycloak Admin API) | nghiên cứu xong (`2a4368b`, `../2026-12-11-native-account/research.md`); chờ chủ project duyệt vì là lane L ba repo |

Pixel 8a đã rút; kiểm trên emulator-5554. Metro chạy ở task nền cổng 11094.
Việc còn lại: review và merge hai nhánh worker, kiểm emulator từng màn mẫu, R1 cho phần preview, `pnpm check` đầy đủ, commit.
