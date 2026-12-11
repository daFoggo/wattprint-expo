# Review

Base `f118161`. R1 snapshot `d66f4a9`, R2 snapshot `d2c54be`. Ngân sách 3 vòng, dùng 2. Thay đổi chỉ là tài liệu.

## R1 (full, Opus): must=2 should=2 minor=5, sửa trong một lượt

| # | Phát hiện | Sửa |
| --- | --- | --- |
| 1 | Sai endpoint `/energy/expected`, đúng là `GET /expected` | spec §4 |
| 2 | Ẩn mọi nút ghi với khách demo là quá tay | Chỉ ẩn route `WritableMembership` (spec §2, plan) |
| 3 | SSE, âm thanh không đi qua được `createApiClient` hiện tại | Thêm chế độ stream và body thô ở GĐ 0 |
| 4 | Thiếu 2 khả năng Wappi trong bảng parity | spec §4, plan GĐ 6 |
| 5-8 | `onResponse` đã có; field là `kind`; 7 chủ đề gợi ý; dòng "cần kiểm" thành "chưa" | spec, plan |
| 9 | Sửa `docs/writing-standard.md` không thuộc việc này | Commit riêng |

## R2 (scoped, Sonnet): ship, must=0 should=0 minor=0

## Verify

| Lệnh | Kết quả |
| --- | --- |
| `pnpm format:check && pnpm check` | Xanh trước các sửa R1: 102 suite, 793 test |
| `pnpm exec jest scripts/docs-links.test.ts`, `pnpm format:check` | Xanh sau các sửa R1: 98 test |

---

# Review GĐ 1, 2, 4 (Tiền, Thiết bị, Thống kê)

Base `036ed65`. Snapshot sau R1 `3179bd2`, sau R2 `cee6eff`. Ngân sách 3 vòng.

| Vòng | Kết quả | Sửa |
| --- | --- | --- |
| R1 (full, Opus) | Thống kê must=2 should=4; Thiết bị must=1 should=2; Tiền must=1 should=3 | Một lượt cho từng giai đoạn; gộp fetch hoá đơn về `features/billing` |
| R2 (scoped, Opus) | Mọi mục đã sửa; mới should=1 (test biểu đồ cộng dồn dùng dữ liệu app không bao giờ tạo ra) | Test dùng `buildDailySeries` thật, bỏ nhánh trống không tới được |
| R3 (scoped, Sonnet) | ship, minor=1: thẻ cộng dồn trống khi số đo còn cache từ kỳ trước | Ẩn cả thẻ, thêm test |

Ruling: giữ biểu đồ cộng dồn vẽ từ số đo thật, không quay về chỉ sửa nhãn (bản cũ nội suy số liệu không có) — sai thì
tốn thêm hai request ở màn Dự kiến cuối kỳ. Ngày thiếu số đo tính 0 kWh, giống web và tab Thống kê.

Ruling: thiết bị chưa ghép (`on = null`) không làm cả nhà thành "daily" — nhà "daily" đã có `home.detail` báo.

Verify: `pnpm format:check && pnpm check` trên cây cuối (số liệu ở commit). Chưa kiểm trên emulator và điện thoại.

---

# Alerts R1 fixes

Base `eb58264`. R1 snapshot `829253b6`. The review budget is three rounds. This uncommitted fix pass is ready
for the coordinator's scoped R2 after verification.

| Finding | Uncommitted fix |
| --- | --- |
| R1.1 | Keep acknowledged anomalies on device detail. Use the backend's unresolved-first order to stop at the resolved boundary. |
| R1.2 | Both add-sheet event templates use the same command as the switches. An active matching rule already satisfies an enable request, so preserve it and its current expiry. |
| R1.3 | Sort Vietnam day sections and alerts within each section newest first. |
| R1.4 | Omit `ends_on` for new device on/off rules so the backend uses its repeating-rule default. |
| R1.5 | Test a page-two match, exhaustion at the total, and the first resolved row even when its kind is unknown. |
| R1.6 | Show the network message on saves that fail without an API response. |
| R1.7 | Explain `home_read_only` on cancellation in English and Vietnamese across both sheets. |
| R1.8 | Remove the unused query key and run-minutes export. |
| R1.9 | Keep next-page failures in the retry footer and preserve the cached list. |
| R1.10 | Exercise all 12 kinds in English and Vietnamese with language fallback disabled. |
| E1 | Round watts for display after summing, so the live chart keeps the full reading precision. |
| E2 | Give sparse endpoint labels space across the chart rather than a single bar's width. |
| E3 | Count the devices in the overflow segment, including the children of grouped room rows, and reuse Now's label. |
| E4 | Keep the API catalog codes through the icon call sites. Use installed Material symbols for every catalog type and appropriate symbols for home alerts. |
| E5 | Format decimals, percentages, and VND with the displayed app locale. Round W and VND to whole units. |
| E6 | Use the design system's primary fill on measured bars in device detail and keep the projection dashed. |

The new regressions were exercised against the original code before the fixes. `pnpm format:check && pnpm check`
passed with 129 Jest suites and 1,100 tests. Expo Doctor passed 19 of 20 checks and flagged seven installed packages
behind the SDK's suggested versions. The dispatch excludes dependency changes and use of the coordinator's Metro
and emulator. Native layout verification and scoped R2 stay with the coordinator.

GĐ 3 R2 (scoped, Opus): ship, 16/16 đã sửa, minor=1 (lỗi hợp đồng bị báo là mất mạng), đã sửa kèm test. Base `eb58264`, snapshot R1 `829253b`.

GĐ 5 R1 (Opus): should=2 minor=5. R2 (scoped): ship, 9/9 đã sửa, minor=1 (kéo tải lại báo lỗi khi mô hình dự báo hỏng), đã sửa. Base `ad7fb66`, snapshot R1 `fb044a9`.
Ruling: nút lập kế hoạch rời màn Đang dùng theo ux.md §2; lối vào nằm ở thẻ dự kiến tab Tiền điện.

GĐ 6 R1 (Opus): must=2 should=2 minor=5. R2 (scoped, Opus): ship, 9/9 đã sửa, minor=1 (lát "Khác" bằng 0 còn trong chú giải), đã sửa kèm test. Base `2cec8eb`, snapshot R1 `399a793`.
Emulator: sheet thiếu lề, donut lặp màu, bàn phím che ô nhập đã sửa và kiểm lại.

## Stage 7 voice fixes

Base commit `58579ba`, pre-fix worktree snapshot `6a84e72da78978ce150408576ad63960c42b6a59`.
The coordinator owns the remaining review and device verification. The fixes are uncommitted.

| Item | Fix |
| --- | --- |
| 1 | Associate the permission prompt with its task signal so other voice tasks still cancel on background. When Android returns permission before the activity resumes, wait for the foreground before recording. |
| 2 | Use the shared voice stop symbol for Finish recording and keep the primary button tint. |
| 3 | Move voice HTTP calls and the transcript schema into the Copilot API and schemas files. Reject empty MP3 data and require the exact audio media type before reading bytes. |
| 4 | Exercise the two screens with Expo Router, real privacy and speech logic, and doubles at the audio and HTTP boundaries. A native playing event determines whether to read the stored answer because player completion can occur without playback. |
| 5 | Finish immediately when the screen is unfocused so the composer can clear its opening state. |
| 6 | Keep the existing privacy patterns and Luhn check. Both callers only need a detection result, so remove redaction and its unused translations. |
| 7 | Clear the silent-retry prompt on each new attempt and show it after a 15-second silent discard. |

`pnpm format:check && pnpm check` passed with 142 Jest suites and 1,195 tests. Expo Doctor passed 19 of
20 checks and reported seven SDK package version mismatches. The coordinator has the Android build,
Metro, and device checks.

GĐ 7 R1 (Opus): must=1 should=3 minor=3. R2 (scoped, Opus): ship, 7/7 đã sửa, 0 mới. Base `58579ba`, snapshot R1 `bd57aee`.
Ruling: các câu đọc trực tiếp gửi song song tới `/voice/speak` như web; 429 rơi về đọc câu trả lời đã lưu.

GĐ 3b R1 (Opus): must=1 should=2 minor=4. R2 (scoped): còn must=1 should=1 (thu hồi token khi mất mạng, bước không có hạn giờ). R3 (scoped): đóng cả hai, must=1 mới (kho khoá hỏng làm bỏ qua thu hồi) minor=2, đã sửa kèm test, không review thêm (hết 3 vòng). Base `3c48e4d`. `pnpm format:check && pnpm check`: 150 suite, 1267 test.
