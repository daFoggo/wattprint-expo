# Plan: sửa lệch logic FE (lane L)

Base expo `21a00b7`. Build: Orca worker codex `gpt-6.2-sol` (effort high), 5 task độc lập theo vùng file; coordinator
kiểm, review R1 (Opus, `sdlc:reviewer`) mỗi task, sửa, R2/R3, rồi commit mỗi task (conventional, không attribution).
Standards: `AGENTS.md`, `docs/data-fetching.md`, `docs/client-state.md`, `docs/components.md`, `docs/design-system.md`,
`docs/performance.md`, `.claude/rules/` (nếu có).

| Task | Báo cáo | Phạm vi file (chỉ task này được sửa) |
| --- | --- | --- |
| F1 money | report-money.md toàn bộ; trong report-insight các mục về phòng, thiết bị, tiền thiết bị; ENR-16, ENR-18 | `src/features/{billing,plan,devices}`, `src/lib/pricing*`, `src/features/stats/rooms*`, `src/screens/{money,plan,devices}`, `src/screens/stats/rooms*`, i18n `money|plan|devices` |
| F2 energy | report-energy.md (trừ ENR-16, ENR-18) | `src/features/{energy,household,weather}`, `src/screens/{now,no-home}`, `src/screens/settings/home*`, i18n `now|home|noHome` |
| F3 insight | report-insight.md (trừ phần của F1) | `src/features/{alerts,stats}` trừ `rooms*`, `src/screens/{alerts,stats}` trừ `rooms*`, i18n `alerts|stats` |
| F4 copilot | report-copilot.md | `src/features/copilot`, `src/screens/wappi`, `src/lib/sse*`, i18n `wappi` |
| F5 platform | report-platform.md | `src/features/{auth,privacy,profile,notifications}`, `src/lib/*` (trừ pricing, sse), `src/screens/{auth,notifications,settings}` trừ `settings/home*`, i18n `account|auth|notifications|privacy|settings` và file i18n chung |

Phát hiện nằm ngoài phạm vi file của task: không sửa, ghi vào mục "Ngoài phạm vi" của `fix-<task>.md` để coordinator giao.
Web sai thì sửa web trong `wattprint-nextjs` (chỉ file liên quan, có test) và ghi rõ.

Mỗi task:
1. Đọc báo cáo vùng; với mỗi mục, xác minh lại bằng code web và app trước khi sửa.
2. Logic mới hoặc sửa logic: test thất bại trước (Jest, cạnh file), rồi sửa. Copy/chuỗi không cần test.
3. Chạy test các file đụng tới; cuối task chạy `pnpm format:check && pnpm check` (nếu lỗi do task khác đang sửa song song,
   ghi rõ, không sửa file ngoài phạm vi).
4. Ghi `fix-<task>.md`: bảng mã mục, trạng thái (đã sửa / ruling kèm lý do / ngoài phạm vi), file, test.
5. Không commit (coordinator commit). Không push.

Kiểm cuối (coordinator): verify đầy đủ một lần, mở các màn đã đổi trên emulator-5554 (sáng, tối), log JS không có `E`.
Sau đó giai đoạn 2: hiệu năng, animation, UI theo `report-perf|anim|ui.md` (plan riêng khi có báo cáo).

## Thay đổi thứ tự (2026-12-12)

Chủ project nhấn mạnh chat Wappi trên app kém cả UI, streaming, animation và tối ưu. F4 (copilot) chờ `report-chat.md`
(brief-chat.md) rồi gộp: sửa logic theo report-copilot.md cùng lúc làm lại UI chat theo thiết kế được chọn, một task, một
phạm vi file, để không sửa hai lần. Thứ tự chạy: F1 (đang chạy), F2, F3, F5, rồi nghiên cứu chat, rồi F4+chat.
