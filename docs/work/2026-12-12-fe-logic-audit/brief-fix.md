# Brief sửa (chung cho F1-F5)

Repo `D:\Dev_Projects\project-wattprint\wattprint-expo` (đọc `AGENTS.md` trước), web tham chiếu
`D:\Dev_Projects\project-wattprint\wattprint-nextjs\apps\dashboard`. Đọc trong thư mục
`docs/work/2026-12-12-fe-logic-audit/`: `spec.md`, `plan.md` (hàng của task bạn: phạm vi file), báo cáo vùng của bạn.
Quy trình: sdlc lane L, coordinator làm review; bạn làm build theo plan.md (mục "Mỗi task"), phong cách ponytail (thay đổi
nhỏ nhất đủ đúng, dùng lại hàm sẵn có, không thêm thư viện). Pnpm only; không `npm`/`yarn`; không sửa `pnpm-lock.yaml`.
Worker khác đang sửa song song các vùng khác trong cùng worktree: chỉ sửa file trong phạm vi của bạn, không `git stash`,
`git checkout`, `git reset`, không commit. Không đọc `.env`, token.
Emulator `emulator-5554` đang chạy app dev (khách, nhà mẫu REFIT House 2); bạn có thể mở màn để kiểm nhanh, không đổi dữ liệu
thật, không gỡ app. Giao nộp: `fix-<task>.md` + worker_done tóm tắt (số đã sửa / ruling / ngoài phạm vi, kết quả check).
