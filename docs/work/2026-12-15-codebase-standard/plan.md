# Plan: chuẩn codebase Expo

> Thực thi: chính session làm việc tuần tự (T1, T2, T6); Orca worker làm T3 đến T5 theo phạm vi không chồng nhau.

**Goal:** cấu trúc, ranh giới và docs của app Expo đạt chuẩn trong `spec.md`, không đổi hành vi ngoài các lỗi nêu ở đó.

**Architecture:** dời file trước (không sửa logic), rồi gộp trùng lặp, rồi tách màn, cuối cùng khoá bằng lint và docs.

**Tech stack:** Expo SDK 58, Expo Router, TanStack Query, Zustand, Uniwind, Jest. Không thêm dependency.

**Spec:** `docs/work/2026-12-15-codebase-standard/spec.md`. Base `454e34c`.

## Global Constraints

- Mỗi giai đoạn: `pnpm check && pnpm format:check` xanh rồi commit (conventional, không attribution, không push).
- Dời file bằng `git mv`; commit dời file không sửa logic.
- Không sửa `src/components/ui/**`. Không barrel. Tên file kebab-case.
- `.tsx` tối đa 300 dòng; màn là `<name>-screen.tsx`, một named export `XxxScreen`.

## Review Focus

- Đăng xuất rồi đăng nhập tài khoản khác khi app còn sống: không còn nháp, thread, cache của người trước.
- Đổi nhà hoặc xoá lịch sử sau khi gộp `stats`: số liệu mới, không lấy cache cũ.
- Rời màn Wappi/voice giữa lúc ghi âm, đọc, stream: huỷ sạch như trước.
- Mất mạng ở màn đã tách: vẫn đúng nhánh offline, giữ dữ liệu cũ nếu trước đây giữ.
- Mở từ thông báo đẩy vào `/alerts?watch=` khi màn đang mở sẵn: mở đúng watch.

## Tasks

### T1: nháp Wappi bị xoá khi đăng xuất (A ARCH-05)

- [ ] Test đỏ trong `src/lib/session.test.ts`: đặt nháp, gọi `clearUserScope()`, nháp và thread rỗng.
- [ ] `src/features/copilot/active-thread.ts` → `src/stores/copilot-thread-store.ts` (Zustand, `reset()`), gọi trong `clearUserScope()`. Giữ test cũ.
- [ ] Commit `fix(wappi): clear chat drafts on sign-out`.

### T2: dời và đổi tên (A ARCH-01, 08, 11, 12, 13, 17, 20; C ARCH-01..03)

- [ ] Script dời theo bảng "Ánh xạ file" của `audit-architecture.md` (với `screens/shared` → `shell`), viết lại mọi đường
  dẫn trong import, `jest.mock`, `require`, config, `sdlc.json`, `.claude/rules/auth.md`.
- [ ] Guard chuyển vào `tests/guards/`.
- [ ] Kiểm, commit `refactor: move files to the codebase standard layout`.

### T3: primitive chung và lớp dữ liệu (một worker; A ARCH-03, 04, 06, 14, 15, 19; S toàn bộ còn lại trừ phán quyết; C DUP)

Phạm vi ghi: `src/features`, `src/components`, `src/lib`, `src/hooks`, `src/shell`, `src/app`, và chỗ gọi trong `src/screens`.

- Produces: `components/shared/{bottom-sheet,number-stepper,styled-symbol,styled-image,safe-area,icons,confidence-badge}.tsx`,
  `components/states/query-state.tsx`, `hooks/use-online.ts`, `hooks/use-vietnam-day.ts`, `lib/time.ts`,
  `lib/route-params.ts`, `features/auth/api.ts`, `stats` đã gộp vào `energy`, hook một chỗ cho tài khoản hiện tại.
- [ ] Lỗi `−0%` và validate email: test đỏ trước.
- [ ] Kiểm, commit theo nhóm.

### T4: tách màn (bốn phạm vi song song, sau T3; A ARCH-16; C SIZE, LOGIC; D SIZE, COMP, LOGIC, SAMPLE, PERF, TEST)

| Worker | Phạm vi ghi |
| --- | --- |
| T4a | `screens/{settings,auth,no-home,notifications}`, component của `profile`, `household`, `privacy`, `notifications` |
| T4b | `screens/wappi`, `features/copilot` (gồm thư mục con `voice/`, `chat/`, `widgets/`) |
| T4c | `screens/{money,plan}` |
| T4d | `screens/{stats,devices,alerts,now,activity}`, `shell/` |

- [ ] Mỗi `.tsx` dưới 300 dòng; logic thuần ra file `.ts` có test; dùng primitive của T3, không tạo bản mới.
- [ ] Chỉ sửa test khi đường import đổi; lỗi PERF có test đỏ trước.

### T5: khoá lại (R1..R13; A ARCH-02, 07, 09, 10, 21, 23..26)

- [ ] `eslint.boundaries.js`, `eslint.config.js` (`max-lines`, `import/order`), mỗi luật một ca trong `tests/guards/boundaries.test.ts`; `tests/guards/structure.test.ts`.
- [ ] Viết lại `docs/architecture.md` (cây, chiều phụ thuộc, bảng "code này để đâu", bảng từ vựng); sửa `AGENTS.md`, `README.md`,
  `docs/{components,client-state,design-system,performance,data-fetching}.md`, skill `wattprint-base`.
- [ ] `pnpm check`, `pnpm format:check`, `npx expo-doctor`; commit.

### T6: kiểm và review

- [ ] Chạy app trên thiết bị/emulator: đăng nhập nhà mẫu, đi qua năm tab, các màn chi tiết, cài đặt, Wappi; logcat không có `E`.
- [ ] R1 `sdlc:reviewer`, sửa, R2/R3; ghi `review.md` gồm bảng phát hiện → commit đã sửa.
