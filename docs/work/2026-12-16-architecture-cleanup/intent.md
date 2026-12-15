# Intent: Dọn triệt để kiến trúc & chất lượng codebase `wattprint-expo`

Record: none. Source: chủ project phản hồi sau đợt refactor `2026-12-15-codebase-standard` và yêu cầu audit sâu 100% codebase (`audit.md`).
Duyệt: chủ project uỷ quyền toàn quyền đề xuất & quyết định kiến trúc tốt nhất ("mục tiêu phạm vi là làm sạch đến cuối, m cứ đề xuất ra những gì tốt nhất để triển khai, ko cần hỏi ý kiến t").

## Vấn đề
Đợt refactor 15/12 mới dọn bề mặt và dựng hàng rào ESLint, chưa đạt độ sạch kiến trúc như `wattprint-nextjs`:
1. Sinh tầng top-level lạ (`src/skin/`, `src/shell/`), trong đó `shell/` trộn layout wiring với modal domain 5 feature (`AddWatchSheet`), còn chrome bị xé sang 3 thư mục.
2. `vercel-composition-patterns` gần như chưa áp dụng thực tế (chỉ có 1 compound component `ChoiceGroup`, còn lại 17 component ≥8 props và 50+ prop drilling ở `WappiWorkspace`).
3. Để qua luật `max-lines: 300`, một số màn bị chẻ cơ học kèm trùng logic và truyền `UseQueryResult` làm prop; 6 file test fixture nằm trong code production `src/`; logic domain bị đẩy xuống `src/lib/`.
4. 5 feature + `AuthUser` vẫn rò DTO `snake_case` ra UI; lặp 61 chỗ lấy locale và 48 chỗ tự check `fetchStatus === 'paused'`; còn danh sách chưa virtualize, `FlashList` mất tối ưu, và vài bug thực sự ở hooks/effects/plugins/test setup.

## Kết quả mong muốn
- Kiến trúc thư mục gọn, 5 tầng rõ ràng tương đương `wattprint-nextjs` (`app -> screens -> features -> components -> lib/stores/hooks/i18n`), không còn `src/skin/` hay `src/shell/` ở top-level, không có code test trong `src/` production.
- Áp dụng thực chất `vercel-composition-patterns` ở các điểm nóng (`WappiProvider`, compound `BottomSheet`, explicit `ActionRow`/`InfoRow`, `AddWatchScreen` modal route + Provider).
- 100% read DTOs chuẩn hoá `camelCase` ở biên Zod schema; xoá boilerplate lặp (`useLocale`, `QueryState` nâng cấp, `useCopilotThreadStore` chuẩn `create()`).
- Sửa dứt điểm các vấn đề hiệu năng RN (`FlashList`, `AnswerCard`, `LineChart`), các bug trong hooks/effects/plugins/`jest.setup.ts`, và đồng bộ lại toàn bộ `docs/` + `.claude/rules/`.

## Ràng buộc
- Giữ nguyên trải nghiệm & hành vi người dùng (không đổi API backend, không đổi copy hay design tokens; `AddWatchSheet` chuyển sang modal route giữ đúng luồng mở/chọn/lưu/đóng).
- Không sửa code vendored upstream trong `src/components/ui/*/index.tsx` ngoài đường dẫn import skin.
- Không động vào `privacy/export.ts` JSON export format (`snake_case` cố ý để khớp bản web).
- Mọi giai đoạn đều đi qua `pnpm format:check && pnpm check`, test đỏ trước cho logic/bug mới, và review SDLC theo ngân sách (tối đa 3 vòng R1–R3).
