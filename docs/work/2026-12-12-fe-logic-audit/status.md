# Trạng thái (đọc đầu tiên sau compact)

Cách làm: `D:\Dev_Projects\project-wattprint\CLAUDE.md` (sdlc + ponytail + superpowers + Orca worker, tự chủ, không debt,
commit local theo giai đoạn, không push). Chủ project (2026-12-12): làm tự động đến khi xong hết, không để debt.

Mục tiêu:
1. Audit logic FE app so với web (5 vùng) rồi sửa hết MUST/SHOULD/MINOR. Lane L (đụng tiền).
2. Nghiên cứu + áp dụng: hiệu năng (perf), animation/chuyển màn/tab bar mượt (anim), nâng cấp UI + header chuông/avatar (ui).
   Ghi chú chủ project: tab bar không có animation, vào trang không mượt; chuông + avatar sát nhau, xấu.
3. Thiết bị: emulator-5554 (Medium_Phone_API_37.0, chủ project đổi 2026-12-12), Metro 11094, deep link 10.0.2.2:11094, khách nhà mẫu REFIT House 2.

Worker (Orca run `run_b4554780600a`, codex gpt-6.2-sol high, chỉ đọc):

| Vùng | Dispatch | Trạng thái |
| --- | --- | --- |
| money | ctx_a1f8ed2ee8fb | xong: 7 MUST, 11 SHOULD, 2 MINOR |
| copilot | ctx_374283719acc | xong: 2 MUST, 12 SHOULD, 5 MINOR |
| energy | ctx_02adb64ba3a9 | xong: 6 MUST, 12 SHOULD, 2 MINOR |
| insight | ctx_bea19db9a66f | xong: 3 MUST, 20 SHOULD, 5 MINOR |
| platform | ctx_ba38a7582ce7 | xong: 2 MUST, 10 SHOULD, 5 MINOR |
| perf | ctx_c71a88b3a60c | xong: report-perf.md (PERF-01..07) |
| anim | ctx_d13cde2417b6 | xong: report-anim.md |
| ui (claude opus) | ctx_5712bd441a9e | xong: report-ui.md, header khuyến nghị C; gradient P3 trái DESIGN.md (loại) |
| chat UI (brief-chat.md, claude opus) | ctx_36e0ddcb17e6 | đang chạy; chủ project nhấn mạnh: chat app rất kém (UI, streaming, animation, tối ưu) |
| F1 money fix | done | commit expo `9934ce4` + fix R1 `7cacbe1`, web `4b0a837`; R1 xong (review.md), R2 ship |
| F2 energy fix | done (claude ctx_0e0eb2963bc7) | commit `f02901d`; R1 Opus đang chạy |
| F3 insight fix | done | commit `e6ac8e9`, web `5980506`; R1 xong (0 must, 1 should, 3 minor), sửa `28d988d` (kèm DEV-02/03); R2 scoped chờ |
| F5 platform fix | done (claude ctx_62d6e4f8a301) | commit `9dfab8c`; R1 Opus đang chạy |
| F4 Wappi + chat UI (brief-F4.md) | claude-opus ctx_10e71dc64b74 | đang chạy; có OF-01 (câu hỏi lặp) đã sửa + test `use-chat.test.tsx`; còn lỗi tsc ở chat-thread/composer/workspace |
| chat research | ctx_36e0ddcb17e6 | xong: report-chat.md (CHAT-01..13); để lại 4 hội thoại thử trong nhà mẫu |

Tiếp theo: đủ báo cáo -> tự kiểm MUST bằng code -> spec.md + plan.md (chia task không chồng file) -> worker sửa (test trước)
-> R1 Opus (sdlc:reviewer) -> sửa -> R2/R3 -> kiểm trên Pixel 8a -> commit theo giai đoạn. Base expo: `6515f36` (commit audit docs).

Cách review mỗi task: commit riêng các file của task (worktree chung), package `review-package.mjs <base> <commit>`, R1 `sdlc:reviewer`; ghi `review.md`.
Giai đoạn 2 sau F1-F5: baseline release (PERF-01), rồi perf + anim + UI (header C...) theo report-perf/anim/ui.md.

Codex hết credit 2026-12-12 ~10:10 UTC (hồi 10:50 UTC): 4 worker chuyển sang antigravity `gemini-4-neon-high` (agent id `antigravity`). Bẫy: worker khác có thể `git add`; trước khi commit task, `git diff --cached --name-only` và chỉ stage file của task.

## Cập nhật 2026-12-12 chiều

- codex hết credit (hồi 10:50 UTC 12/12), antigravity hết quota đến 2026-12-14 18:24 UTC: worker chạy Claude.
- Phản hồi của chủ project trên emulator: [owner-feedback.md](owner-feedback.md) (OF-01..07). Làm sau F4, trước phase 2.
- `scripts/docs-links.test.ts` bỏ qua `report-*`, `brief-*` của thư mục này (bản chụp audit, đường dẫn viết tắt W/ A/).
- Test `account.test.tsx` "session warning" từng fail một lần khi máy quá tải (findBy 1 s); chạy lại 3 lần đều pass.
  Theo dõi ở lần chạy full suite cuối.
- Tiếp theo: R1 F2/F5 → sửa → R2; R2 scoped F3 (`review-package.mjs e6ac8e9 28d988d`); chờ F4 xong → commit + R1;
  OF-01..07; rồi phase 2 (perf, anim, UI).

## Cập nhật 2026-12-12 tối (bàn giao sang session có Mobbin)

- Xong và commit: F1, F2 (`165552b`), F3 (`28d988d`), F5 (`68fceb6`), test bổ sung sau R2 (`667801d`). R2 của F2, F3, F5
  đều ship (review.md). OF-05 xong (`a1fbfd4`).
- F4 (worker Orca `ctx_10e71dc64b74`, dispatch còn mở): code chưa commit trên đĩa (copilot, wappi, `src/app/_layout.tsx`
  thêm KeyboardProvider, package.json, jest.setup.ts). Đã nhắn worker làm nốt: kiểm emulator, KeyboardProvider ở các màn có
  ô nhập, fix-F4.md, worker_done. Phần đối chiếu Mobbin (Grok) cho chat chờ session mới. Test OF-01 của tôi:
  `src/features/copilot/hooks/use-chat.test.tsx` (phải giữ).
- OF-02 đang làm dở, chưa commit:
  - đã có `src/features/energy/activity.ts` + test (xanh), `src/screens/now/activity-list.tsx` (5 dòng + hàng "Xem cả 24 giờ
    (N)"), màn `src/screens/activity/index.tsx` (FlashList, nhóm theo giờ), route `src/app/(app)/activity.tsx`, key i18n now.
  - còn thiếu: sửa test `now.test.tsx` "opens weather and expands the initially five-row activity list" (giờ là điều hướng
    `/activity`), test cho màn activity, prettier/eslint/tsc, review R1, kiểm emulator.
- Chủ project đổi ý 2026-12-12: dùng Mobbin (MCP) cho toàn bộ phần audit/cải thiện UI-UX và chat Wappi kiểu Grok.
- Yêu cầu trang trí (09:37, chưa làm): tìm skill và cách tư duy tốt nhất (ví dụ `pnpx skills add anthropics/skills --skill
  algorithmic-art`, `canvas-design`) để dựng artifact trang trí cho UI app, kèm audit để app trông hiện đại hơn.
  report-ui.md §1 đã đánh giá skill: algorithmic-art/canvas-design dùng được gián tiếp (hoạ tiết tĩnh SVG, mỗi theme một
  bản, cho onboarding, trạng thái rỗng, nền đầu màn); mẫu HTML ở ui-research/ (header-options, improvements).

## Cập nhật 2026-12-12 đêm (đóng đợt)

- OF-01..08 xong ([owner-feedback.md](owner-feedback.md)); Laws of UX: bảng kết quả trong
  [plan-lawsofux-audit.md](plan-lawsofux-audit.md).
- Review, kiểm tra, đo release và PERF: [review.md](../2026-12-12-release-audit/review.md).
- Bỏ: yêu cầu trang trí SVG (chủ project bỏ sau ba bản mẫu).
- Chờ chủ project: gradient đầu màn Đang dùng; thu gọn header ba tab; chạy
  script google-picture.sh của repo wattprint-fastapi trên Keycloak production.
- Ảnh chụp và tài liệu tham khảo trong thư mục này giữ ở máy, không đưa lên repo công khai.
