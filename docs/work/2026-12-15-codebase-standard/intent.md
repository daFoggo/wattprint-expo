# Intent: chuẩn codebase cho app Expo

Record: none (yêu cầu trực tiếp của chủ project, 2026-12-15). Lane L: refactor nhiều module, gồm `src/features/auth/**`.

## Vấn đề (lời chủ project)

Next.js có chuẩn codebase trong docs và tổ chức thực tế rất tốt. Mở project Expo thì lướt qua đã thấy rất bẩn.
Cần audit kỹ toàn bộ screen, layout, component; liệt kê hết hiện trạng; định hướng và xử lý triệt để, đạt mức như
Next.js. Xác định phần nào của chuẩn Next.js, Vercel React best practices và composition patterns áp dụng được cho Expo.

## Kết quả cần có

1. Báo cáo audit toàn bộ, mỗi vấn đề có bằng chứng file:dòng.
2. Chuẩn codebase Expo viết trong `docs/`, máy kiểm được (ESLint, guard test) thay vì chỉ ghi chữ.
3. Code đã refactor theo chuẩn đó; hành vi không đổi; test, lint, typecheck, format xanh; chạy được trên thiết bị.

## Ràng buộc

- Không đổi hành vi, giao diện, hợp đồng API. Không thêm dependency nếu không bắt buộc.
- Commit local theo giai đoạn, không push (CLAUDE.md gốc).

## Phê duyệt

Chủ project đã uỷ quyền trong CLAUDE.md gốc (tự chủ, không hỏi giữa chừng). intent, spec, plan coi như được duyệt theo
uỷ quyền đó.

Base: expo `454e34c` (cây sạch). Baseline: `pnpm check` 180 suite / 1526 test đạt, `pnpm format:check` đạt.
