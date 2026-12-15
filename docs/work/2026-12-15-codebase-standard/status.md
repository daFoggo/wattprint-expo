# Trạng thái

Đọc file này trước khi làm tiếp. Kế hoạch: `plan.md`. Base `454e34c`.

| Giai đoạn | Trạng thái |
| --- | --- |
| T1 xoá nháp Wappi khi đăng xuất | xong |
| T2 dời, đổi tên | xong |
| T3 primitive chung, gộp `stats` vào `energy` | xong (191 suite, 1483 test) |
| T4 tách màn | xong (207 suite, 1521 test; tên test đối chiếu đủ) |
| T5 lint, guard, docs | xong (209 suite, 1558 test; expo-doctor 20/20) |
| T6 thiết bị, review | xong (R1, R2; xem `review.md`) |

## Phần T3 để lại, T4 hoặc T5 phải đóng

Worker báo làm một phần (ID trong `audit-shared.md`, `audit-screens-account.md`, `audit-architecture.md`):

- S PLACE-01/03/04/05, S COMP-05: vị trí module và widget còn lại. T4.
- S FEAT-01/03/04, S DEAD-01/02, S PERF-02/03, S STATE-01 phần còn lại, D DUP-02: xét lại ở T4/T5.
- A ARCH-06, S DUP-04 (privacy giữ contract home và export riêng), S COMP-01/02/03/06, C ACC-DUP-05/06
  (giữ API hàng, kích thước, a11y): đề xuất giữ; reviewer R1 xác nhận.
- S I18N-01: nhãn che dữ liệu cá nhân giữ nguyên.

Phán quyết thêm: locale đổi sang `no-home.*.json`, namespace vẫn `noHome` (test `src/i18n/areas.test.ts`).

## Tạm dừng ở T4 (2026-12-15)

Code T4 nằm trong working tree, **chưa commit** (HEAD `670f0d5`, khoảng 285 file). Không checkout, reset, stash hay clean.

Bốn worker Codex hết credit sau khoảng 10 phút, đã dừng hết. Không worker nào gửi báo cáo, nên ID audit nào xong là chưa rõ.
Brief của chúng: `C:/Users/Foggo/AppData/Roaming/orca/chat-scratch/49b0acfdf2c5d853bf288b97de99dd90/t4{a,b,c,d}-spec.md`
(nếu mất: xem bảng T4 trong `plan.md`).

Kiểm lúc dừng (chưa chạy lint):

| Kiểm | Kết quả |
| --- | --- |
| `.tsx` quá 300 dòng | 0 |
| typecheck | 17 lỗi: `screens/wappi/use-workspace-chat.ts` (10), `screens/money` (5), `wappi/components/workspace.tsx` (1), `features/plan/math.test.ts` (1) |
| jest | 10 test fail / 1491, ở 8 suite |

Suite fail: `features/plan/math`, `features/privacy/export`, `features/profile/hooks/use-account-mutations`,
`screens/money/money`, `screens/now/now`, `screens/settings/components/{email-sheet,password-sheet}`,
`tests/guards/docs-links`.

## Làm tiếp

1. Chủ project: từ giờ worker chỉ dùng Claude (đang chạy `ctx_cc2df638d4a4`, `ctx_366dacb159da`).

2. `pnpm check && pnpm format:check` xanh, rà diff test (không được yếu đi), commit T4.
3. T5, rồi T6 (thiết bị + R1 `sdlc:reviewer`, R2/R3, `review.md`).

## Sau T4: còn mở, đóng ở T5

Chi tiết Wappi/stats/devices/alerts: `report-t4bd.md`.

- `screens/now/components/plan-card.tsx`: dùng `progressForPlan(plan, bill)`, xoá `planTariff` và adapter.
- `SnackbarHost` trùng ở `src/app/(app)/_layout.tsx` (A ARCH-04): kiểm rồi xử lý.
- forgot-password `rate_limited` chuyển vào `features/auth/auth-error.ts` (C LOGIC-01).
- Render helper test chung và dọn locale `vi` trong test (C TEST-01); câu ghép chuỗi chuyển vào file locale (C I18N-01).
- Jest cảnh báo "worker failed to exit gracefully": tìm timer/handle bị rò.
- PERF-03: `lib/auth/session.ts` listener flag. `use-chat`/`use-voice-task` giữ memo tay (compiler bỏ qua hai file).
- Chủ project (2026-12-15): test trong `src/` gom vào thư mục `__tests__/` như `wattprint-nextjs`.
- Đề xuất giữ vì đổi UI/a11y: COMP-02 (SectionLabel, SwitchRow), C STATE-01/02, UI-01/02, DUP-05.
