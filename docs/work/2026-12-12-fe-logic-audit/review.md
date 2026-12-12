# Review

Budget mỗi task: R1 full (Opus) + tối đa 2 vòng scoped.

## F1 money

Base expo `6515f36`, web `e1797f9`. R1 trên expo `7faa8f0` (commit lỗi gộp nhầm file F2), web `4b0a837`. Commit F1 làm lại: `9934ce4`.

R1: must 2, should 2, minor 2. Web: không có phát hiện.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | must | Commit gộp nhầm 5 file F2 do worker khác đã `git add`. Đã `reset --soft`, bỏ 5 file khỏi index, commit lại `9934ce4` chỉ gồm file F1. |
| 2 | must | `src/screens/stats/stats.test.tsx` còn kỳ vọng "Cuối kỳ". File thuộc F3; đã giao F3 sửa (worker F3, mục d). Ruling: test này nằm trong commit F3, không sửa ở F1 — tránh hai worker sửa cùng file — nếu sai: suite Thống kê đỏ giữa hai commit F1 và F3, không lên main vì chưa push. |
| 3 | should | `useBillingCycleRefresh` có test renderHook: hết kỳ thì invalidate 4 key; trong kỳ hoặc chưa có bill thì không. |
| 4 | should | Kẹp và quy đổi stepper chuyển vào `features/plan/math.ts` (`standbyCut`, `stepperToCut`) có test round-trip. |
| 5 | minor | `money/forecast.tsx`: đang refetch thì hiện `LoadingState` thay vì "không có dự báo". |
| 6 | minor | Khi sang kỳ cũng invalidate `billingKeys.past`. |

R2 scoped (Sonnet) trên `9934ce4..7cacbe1`: cả 6 mục đã xử lý, không có lỗi mới, verdict ship. ESLint và jest đã chạy trước commit (sạch, 112 test). Còn mở: F3 phải sửa `stats.test.tsx` trong commit của F3.

## F3 insight

Base expo `7cacbe1`, web `4b0a837`. R1 (Opus, full) trên expo `e6ac8e9`, web `5980506`: must 0, should 1, minor 3.
Mục F1 còn mở (`stats.test.tsx`) đã sửa trong `e6ac8e9`.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | should | `powerRangesQuery` chưa có test. Thêm test trong `stats/api.test.ts`: 4 lượt `/energy/series` cùng một `until`. |
| 2 | minor | Đuôi nét đứt làm mất chấm "mới nhất". `LineChart` lấy điểm `projected` khi slot `y` rỗng; test `line-chart.test.tsx`. |
| 3 | minor | `activeDeviceDays` chưa có test. Hàm nhận `now` và tự tính khung 7 ngày giờ VN; test hai mép khung. |
| 4 | minor | Tiêu đề bậc ở Now cần thay đổi F2 (truyền bill vào `alertCopy`). Commit F2 ngay sau commit này. |

Cùng commit: DEV-02 và DEV-03 nối vào `devices/detail.tsx`. Thành viên quyền theo ngày được đặt watch theo ngày, menu
bật/tắt chỉ có khi có số đo trực tiếp. Màn này liệt kê mọi bất thường của thiết bị bằng `DeviceAnomalyAlerts`, kể cả
mục đã giải quyết. `AddWatchSheet` coi thiết bị `on === null` là theo ngày, như `byDay` của web. Bỏ
`deviceAlertQuery` vì không còn dùng. Jest 143 đạt, ESLint sạch trên các file đã đổi.

Bỏ qua, như reviewer ghi: web cũng xoá rồi mới tạo lại sự kiện thiết bị (ALT-06, việc của backend); bất thường nằm ngoài
5 dòng đầu bị ẩn trên cả web và app (DEV-03).

R2 (scoped) trên `28d988d`: bốn mục đều đã xử lý, không có lỗi mới, verdict ship (must 0, should 0, minor 0).

## F2 energy

R1 (Opus, full) trên `f02901d`: must 0, should 2, minor 2.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | should | Logic nửa đêm ở Now chưa có test. Thêm hai test `now.test.tsx`: bill lưu từ hôm qua không định giá hôm nay; qua 0 giờ VN thì invalidate bill và devices (fake timer). Cả hai đỏ khi gỡ logic. |
| 2 | should | Phép so với mức thường ngày nằm trong màn hình. Tách thành `usualDelta` (`features/energy/usual.ts`) có test: ngưỡng 5 %, tiền chênh, không có giá, expected 0. |
| 3 | minor | Key `now.today` không còn dùng: xoá ở en và vi. |
| 4 | minor | `updateHome` ném `ZodError` thô. Đổi sang `safeParse` và ném `ContractError`, không gọi API; test. |

R2 (scoped) trên `165552b`: bốn mục đã xử lý, verdict ship. Theo ghi chú của reviewer, test "hôm qua" kiểm thêm
rằng dòng thiết bị cũ không hiện.

## F5 platform

Base expo `f02901d`. R1 (Opus, full) trên `9dfab8c`: must 1, should 1, minor 2.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | must | Xoá lịch sử chưa reset cache alerts và plan (backend `erase.py` xoá `tb_alert`, cắt ngày của plan). Predicate thêm `['alerts','inbox',home]` và `['plan',home]`; test xoá kiểm cả hai, và nhà khác vẫn giữ. |
| 2 | should | Bỏ ô xác nhận mà không có nút hiện mật khẩu. Thêm nút hiện/ẩn (48 dp, nhãn VI/EN) như `PasswordInput` của web; test. |
| 3 | minor | Mất mạng khi đang mở hộp thoại xoá: hộp thoại đóng và báo `errors.network`. Đọc `onlineManager.isOnline()` lúc bấm vì cờ đã render có thể chậm; test xoá chat khi offline. |
| 4 | minor | Gửi lại mã email thành công thì báo snackbar "Đã gửi mã mới đến …"; test. |

Bỏ qua, như reviewer ghi: PLT-15 là quyết định sản phẩm (đã ghi ruling trong fix-F5.md). Dòng `offHint` chỉ đúng trên Android, mà
hiện app chỉ nhắm Android.

R2 (scoped) trên `68fceb6`: bốn mục đã xử lý, verdict ship. Theo ghi chú của reviewer, thêm test offline cho hộp
thoại xoá lịch sử (trước chỉ có test cho xoá chat).

## F4 Wappi chat + copilot

Base expo `d08a850`. R1 (Opus, full) trên `adecd3e` (package từ `01ea146`, nên không thấy `workspace.tsx`; đã dời hunk đó vào commit Wappi): must 2, should 3, minor 6.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | must | Rảnh tay im lặng khi một phần TTS lỗi: queue tự `abort` nên `speech.signal.aborted` chặn đọc cả câu. Dùng ref `interrupted`, phát cả câu bằng controller riêng để Ngắt vẫn cắt được. Test `voice.test.tsx` đỏ khi bỏ sửa. |
| 2 | must | Rule UI: bỏ `bg-background` ở nút nhảy (variant outline đã có nền), `style` tĩnh sang `className`, chip trích dẫn không còn là nút (nút Nguồn dưới câu đã mở sheet). |
| 3 | should | Xoá hai hội thoại chồng nhau: dùng `mutateAsync(...).finally(forget)` thay `onSettled` của `mutate`. Test `use-conversation-actions.test.tsx` đỏ khi bỏ sửa. |
| 4 | should | `workspace.tsx` nằm nhầm trong commit OF-02: reset mềm, tách lại hai commit (`e971382`, `adecd3e`). |
| 5 | should | Neo cuộn lần gửi đầu: còn mở, worker F4 vẫn đang sửa `workspace.tsx`; cần kiểm emulator + gfxinfo. |
| 6 | minor | "Gửi bản đã che" tắt khi bản che dài quá 2000 ký tự. |
| 7 | minor | `copiedId` tự về trống sau 2 giây. |
| 8 | minor | Test `?watch=` mở tab Theo dõi (`alerts.test.tsx`). |
| 9 | minor | Xoá `hasPersonalData`, khoá i18n `steps.count_*`; (comment lạc ở `workspace.tsx` thuộc worker). |
| 10 | minor | `chart.ts`: nhãn có múi giờ (17:00Z) tính là nửa đêm Việt Nam; test thêm. |
| – | ngoài giới hạn | "· Xs" mất khi tải lại hội thoại vì hàng đã lưu không có `startedAt`: ghi nhận, giữ như web. |

Fix commit `019d3b1`. R2 scoped chờ sau khi `workspace.tsx` xong.

R2 (scoped, `019d3b1` + `023317e` + `2b2a92f`): mục 1-10 đã xử lý, avatar không có lỗi mới, verdict ship
(must 0, should 0, minor 0). Ngoài phạm vi: phần TTS đầu đã phát mà phần sau lỗi thì đoạn còn lại im lặng
(`live-speech.ts`, có từ trước) - sửa trong đợt Grok.
