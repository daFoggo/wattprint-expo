# Task 5 · Tiền điện và Hoá đơn

Ngày 2026-12-05. Lane L, theo [plan](plan.md) và [spec](spec.md) đã duyệt.

## Bàn giao

- `src/screens/money/index.tsx`: segmented Thiết bị / Bậc giá, tiền đến nay, thanh theo thiết bị, thẻ Kế hoạch và Các kỳ.
- `src/screens/bill/index.tsx`, `src/screens/bill/history.tsx`: dự kiến, khoảng, tiến độ ngày, thang bậc, bảng bậc và
  VAT, dòng thiếu dữ liệu, nút lập kế hoạch; cột và danh sách 6 kỳ.
- Phần lớn mã do lượt trước để lại, chưa có report. Lượt này kiểm lại và chỉnh ba chỗ: chú giải và số đã tiết kiệm bỏ
  đuôi tiền như ảnh duyệt (`src/screens/money/format-amount.ts`); kỳ trong lịch sử ghi dạng `11/2026`; nút lập kế
  hoạch nằm trên bảng bậc.
- Chuỗi ở bốn file area `money`, `bill`.

## Kết quả lệnh

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec jest src/screens/money src/screens/bill src/features/billing src/i18n/areas scripts/design-guard scripts/uniwind-guard scripts/boundaries` | 7 suite, 84 test đạt. |
| `pnpm exec eslint --max-warnings 0` trên file của task | Exit 0. |
| `pnpm exec prettier --check` trên file và locale của task | Đạt. |
| `pnpm exec tsc --noEmit` | Lần cuối không báo lỗi. Lần giữa chừng có lỗi ở file plan và wappi của worker khác. |

Trước khi sửa ba chỗ trên đã cập nhật assertion, nhưng lần chạy đó báo suite không chạy được, nên chưa thấy đỏ đúng
lý do.

## Số chữ (bản vi, đếm từ cây render trong Jest, không phải trên máy)

- Tiền điện: văn bản khớp ảnh duyệt, trừ phần trăm tính từ mock là 6,6% (ảnh ghi 5%).
- Các kỳ: khoảng 39 chữ.
- Hoá đơn: phần đầu đến hết nút khoảng 31 chữ. Bảng bậc nằm sau nút; nếu vài hàng lọt vào màn đầu thì vượt 40.

## Chưa kiểm

- Emulator và điện thoại: bố cục, sáng/tối, số chữ thật của màn đầu, logcat, so ảnh (coordinator soát sau).
- Cột kỳ này ở thẻ Các kỳ chỉ có viền đứt; ảnh duyệt còn tô phần đã dùng. `src/components/bar-chart.tsx` của task 3
  chưa hỗ trợ.
- Thang bậc không ghi giá trên hình; giá nằm ở bảng bậc.
- `pnpm format:check && pnpm check` toàn repo, `npx expo-doctor`, review: chưa chạy. Chưa commit.
