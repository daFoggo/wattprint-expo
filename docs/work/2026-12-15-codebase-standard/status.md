# Trạng thái

Đọc file này trước khi làm tiếp. Kế hoạch: `plan.md`. Base `454e34c`.

| Giai đoạn | Trạng thái |
| --- | --- |
| T1 xoá nháp Wappi khi đăng xuất | xong |
| T2 dời, đổi tên | xong |
| T3 primitive chung, gộp `stats` vào `energy` | xong (191 suite, 1483 test) |
| T4 tách màn | đang làm |
| T5 lint, guard, docs | chờ |
| T6 thiết bị, review | chờ |

## Phần T3 để lại, T4 hoặc T5 phải đóng

Worker báo làm một phần (ID trong `audit-shared.md`, `audit-screens-account.md`, `audit-architecture.md`):

- S PLACE-01/03/04/05, S COMP-05: vị trí module và widget còn lại. T4.
- S FEAT-01/03/04, S DEAD-01/02, S PERF-02/03, S STATE-01 phần còn lại, D DUP-02: xét lại ở T4/T5.
- A ARCH-06, S DUP-04 (privacy giữ contract home và export riêng), S COMP-01/02/03/06, C ACC-DUP-05/06
  (giữ API hàng, kích thước, a11y): đề xuất giữ; reviewer R1 xác nhận.
- S I18N-01: nhãn che dữ liệu cá nhân giữ nguyên.

Phán quyết thêm: locale đổi sang `no-home.*.json`, namespace vẫn `noHome` (test `src/i18n/areas.test.ts`).
