# Review

Base `454e34c`. Verify: `pnpm format:check && pnpm check`.

## R1 (Opus, full, package ở `b079974`, snapshot `d46e67374343958d2c149efc4139d47cb3d6a660`)

must=1 should=0 minor=1.

| Phát hiện | Mức | Sửa ở |
| --- | --- | --- |
| `RoundIconButton` `ghost: ''` rơi về `bg-card` (nút hộp thư có vòng tròn; chủ project cũng thấy) | Must | `7297e3f` |
| `useVoiceTask` trả kèm `streamChat`, `transcribe` | Minor | `7297e3f` |

## Verifier (emulator-5554, khách xem nhà mẫu)

Không thấy hồi quy nào khác so với `454e34c`. Lỗi có từ trước, đã sửa ở `7297e3f`: `<Trans>` giữ ngôn ngữ cũ
sau khi đổi ngôn ngữ (guard `tests/guards/trans-guard.test.ts`).

Chưa chạy được trên máy, cần đăng nhập tài khoản thật: sửa nhà, thành viên và lời mời, xoá lịch sử, tên,
email, mật khẩu, 2FA, phiên, cài đặt thông báo, watch và push vào `/alerts?watch=`. Các phần này chỉ có test
và đọc code.

## Kiểm cuối

210 suite, 1564 test, lint, typecheck, format pass; expo-doctor 20/20 (ở `b079974`).

## R2 (scoped, fix `b079974..7297e3f`)

Verdict ship; ba mục đã đóng. Mục mới (Minor): guard `<Trans>` bỏ sót vài dạng thẻ, đã sửa sau R2.
Budget: 2/3 vòng.

## Kiểm lại trên emulator sau sửa (`7297e3f`)

Pass: đổi VI/EN tại chỗ, nút hộp thư, đọc chính tả và rảnh tay (mic nhả đúng), logcat không có dòng E.
Chưa kiểm: nói thật qua mic, điện thoại thật.

## R3 (Sonnet, scoped, `7297e3f..91202e7`, chỉ `tests/guards/trans-guard.test.ts`, 33 dòng diff)

Kiểm mục Minor của R2 (guard `<Trans>` bỏ sót dạng thẻ). Verdict ship, must=0 should=0 minor=0.
Guard đếm `<Trans\b` so với `<Trans\s+t=\{t\}`, nên không phụ thuộc dạng thẻ; 3 file trong `src`
(`bill-tier-card`, `forecast-overview`, `now-screen`) đều có `t={t}` đầu tiên, không import `Trans as ...`.
`jest tests/guards/trans-guard.test.ts`: 5 test pass. Reviewer không xét `t` có đến từ `useTranslation()`, spec không đòi.
Ngân sách: 3/3 vòng, không còn mục mở.

## expo-doctor trên cây cuối

`npx expo-doctor`: 20/20 pass (2026-12-15, sau `b37fafc`; cây có thay đổi nút heading chưa commit, không ảnh hưởng cấu hình).

## Chủ project đã tự kiểm

Các luồng cần đăng nhập (sửa nhà, thành viên và lời mời, xoá lịch sử, tài khoản, cài đặt thông báo, watch và push) do chủ project
tự kiểm trên điện thoại thật; agent không chạy lại.

