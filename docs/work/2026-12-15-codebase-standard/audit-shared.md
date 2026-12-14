# Audit Codebase (Độc Lập) — `wattprint-expo` (Shared & Features)

- **Ngày kiểm toán:** 2026-12-15
- **Phạm vi:** `src/components/**` (bỏ qua `src/components/ui/**` vendored), `src/skin/**`, `src/features/**`, `src/hooks/**`, `src/lib/**`, `src/stores/**`, `src/i18n/**` — tổng cộng **355 file** (gồm code nguồn, test colocated và file locale JSON; bỏ qua file sinh tự động).
- **Chuẩn đối chiếu:** `wattprint-expo/AGENTS.md`, `docs/architecture.md`, `docs/components.md`, `docs/data-fetching.md`, `docs/client-state.md`, `eslint.boundaries.js`, `wattprint-nextjs/docs/project-structure.md`, cùng 4 skill (`expo-project-structure`, `vercel-composition-patterns`, `vercel-react-native-skills`, `vercel-react-best-practices`).
- **Tính chất:** Chỉ đọc, đánh giá độc lập dựa trên mã nguồn thực tế (không tin mặc định tài liệu của Expo).

---

## 1. Tóm tắt đánh giá tổng quan

Nhận xét *"mở project Expo thì lướt qua đã thấy rất bẩn"* là **có cơ sở rõ ràng về mặt tổ chức cấu trúc và tính nhất quán**, dù phần hạ tầng lõi (`src/skin/`, `src/lib/http.ts`, `eslint.boundaries.js`, việc tuân thủ React 19 không dùng `forwardRef`/`useContext`/`TouchableOpacity`/`Image` của RN) thực chất được viết khá cẩn thận.

Lý do nhìn repo bị "bẩn" ngay khi mở:
1. **Rác cấu trúc ở gốc feature và thư mục chung:** `src/features/copilot/` đổ phẳng **17 file nguồn + 11 file test** ngay tại gốc (gồm cả file 1 dòng `replies.ts`, file JSON `wappi.avatar.json`, và store tự viết `active-thread.ts`); `src/components/` đổ phẳng lẫn lộn giữa UI tái sử dụng, app-shell (`floating-tab-bar.tsx`, `snackbar.tsx`), file 1-nơi-dùng (`screen-header.tsx`, `action-icons.tsx`) và hằng số spacing (`spacing.ts`); `src/lib/` đổ phẳng 7 file auth chung với helper 1-màn-hình (`share-geometry.ts`, `token-picture.ts`).
2. **Vi phạm hai chiều quy tắc phân vị:** Một số thành phần dùng chung nhiều miền bị nhốt trong 1 feature (`NumberStepper` trong `alerts` nhưng `plan` phải import; `useVietnamDay` trong `billing` nhưng 4 miền phải import; `WappiAvatar` trong `copilot` nhưng 6 miền phải import), ngược lại nhiều component/helper chỉ dùng đúng 1 nơi lại nằm ở `src/components/`, `src/lib/`, `src/hooks/`, hoặc `src/features/*/components/` với tên không đồng nhất.
3. **13 feature không theo cùng một khuôn mẫu:** Lệch chuẩn ở `queryKey` (feature có `homeId`, feature không, riêng `stats/queries.ts` nửa có nửa không; `energy` không có key factory), lệch ở `api.ts` (`auth` không có `api.ts`, `privacy/export.ts` gọi thẳng `apiClient`), lệch ở `hooks/` (chỉ `profile` bọc `useMe()` 1 dòng; `auth` tách 6 file nhỏ; `alerts`/`plan` set `networkMode: 'always'`), lệch ở `schemas.ts` (nhét formatting/grouping vào schema; `plan/math.ts` vẫn dùng snake_case).
4. **Lách ranh giới và copy-paste giữa các feature:** Vì `eslint.boundaries.js` cấm feature import nhau, code phát sinh hai vết bẩn lớn: (a) hardcode raw `queryKey` của feature khác trong `auth` và `privacy`, và (b) copy-paste nguyên văn 5 type + 2 hàm math giữa `billing` và `devices` (`weekTotals`/`versusUsual`), cùng `monthBefore` giữa `billing` và `stats`, cộng 7 chỗ lặp `vnMidnight` và 4 lần lặp `withUniwind(SymbolView)`.
5. **Lỗ hổng thực tế do lệch tài liệu:** `copilotThreads` (`active-thread.ts`) là state user-scoped (chứa active thread + draft tin nhắn) nhưng **không hề được xóa khi đăng xuất** (`clearUserScope()`), trong khi `docs/client-state.md` vẫn ghi nhầm là draft nằm trong `useState` của `workspace.tsx`.

### Thống kê phát hiện

| Mức độ | Số phát hiện | Danh sách ID |
| --- | :---: | --- |
| **MUST** | 10 | `ARCH-01`, `ARCH-02`, `ARCH-03`, `PLACE-01`, `PLACE-02`, `COMP-01`, `COMP-02`, `FEAT-01`, `DUP-01`, `DEAD-01` |
| **SHOULD** | 18 | `ARCH-04`, `ARCH-05`, `ARCH-06`, `ARCH-07`, `PLACE-03`, `PLACE-04`, `COMP-03`, `COMP-04`, `COMP-05`, `FEAT-02`, `FEAT-03`, `FEAT-04`, `DUP-02`, `DUP-03`, `DUP-04`, `PERF-01`, `PERF-02`, `STATE-01` |
| **MINOR** | 5 | `PLACE-05`, `COMP-06`, `DEAD-02`, `PERF-03`, `I18N-01` |
| **Tổng** | **33** | *(10 MUST, 18 SHOULD, 5 MINOR — kiểm toán trên 355 file: 206 OK, 149 có ≥1 phát hiện)* |

---

## 2. Đối chiếu `wattprint-nextjs/docs/project-structure.md` — phần nào áp dụng được cho Expo?

| Quy tắc từ `wattprint-nextjs/docs/project-structure.md` | Áp dụng cho `wattprint-expo`? | Thực tế hiện tại ở `wattprint-expo` |
| --- | :---: | --- |
| **Vertical Slices (`features/<name>/`)** với cấu trúc tệp cố định, chỉ tạo file cần thiết | **Có** | Đã có 13 feature nhưng thực thi không đồng đều (`copilot` 17 file gốc, `auth` thiếu `api.ts`, `energy` thiếu `energyKeys`). |
| **`app/` chỉ làm Routing & Composition** (tương ứng `src/app/` + `src/screens/` ở Expo) | **Có** | `src/app/` mỏng, nhưng ranh giới `src/screens/<name>/` vs `src/features/<name>/components/` bị mơ hồ (`PLACE-04`). |
| **Route-Agnostic Features** (feature không biết URL/route) | **Có** | Bị vi phạm ở `EyebrowCard`, `WidgetView`, `copilot/widget-links.ts`, `notifications/inbox.ts` (`ARCH-04`). |
| **Component Scopes tách bạch:** Page-Local (`screens/<name>/`), Feature-Domain (`features/<name>/components/`), App-Wide Shell (`components/layout/`), App-Wide Shared (`components/shared/` hoặc `components/`), Primitive UI (`components/ui/`) | **Có** | Chưa tách `components/layout/` (`FloatingTabBar`, `SnackbarHost` nằm lẫn ở `src/components/`); nhiều component 1-screen bị nhét vào `features/*/components/` hoặc `src/components/`. |
| **Vercel Composition Patterns** (không boolean prop proliferation, compound components, children over render/label props, React 19 `ref`/`use()`) | **Có** | React 19 `forwardRef`/`useContext` **sạch 100%**; nhưng vi phạm boolean props (`COMP-03`), monolithic `ListRow` (`COMP-01`), `SheetHeader` (`COMP-02`), `Choice` thiếu Context (`COMP-04`). |
| **Screen/Page không gọi thẳng `server.ts`/`api.ts`** | **Có** | Bị phá ở `wappi/voice.tsx`, `wappi/workspace.tsx`, `app-header/push-notifications.tsx` (`ARCH-06`). |
| **Không barrel file (`index.ts` re-export)** | **Có** | Tuân thủ tốt trong toàn phạm vi (không có barrel file trong `features/` hay `components/`). |
| **RSC / `server-only` / `"use server"` / `dal.ts` / URL-first filter state / Turborepo `packages/`** | **Không áp dụng** | Expo là single-repo React Native client-only (không SSR/RSC); dùng TanStack Query + Zustand + MMKV + `src/components/ui/` + `src/skin/` thay cho `packages/ui`. |

---

## 3. Sai lệch giữa tài liệu Expo (`docs/`) và mã nguồn thực tế

Các điểm chứng minh không thể tin tài liệu Expo mà phải đọc code thật:
1. `docs/architecture.md:23` khai báo `src/features/<name>/screens/*-screen.tsx`, nhưng **0/13 feature** có thư mục `screens/` (toàn bộ screen nằm ở `src/screens/`).
2. `docs/architecture.md:24` khai báo `store.ts`, nhưng `copilot` đặt tên `active-thread.ts` và không dùng Zustand. Bảng "Current features" cũng bỏ sót `auth`.
3. `docs/architecture.md:43` quy định component trong feature phải có prefix `<feature>-*.tsx`, nhưng 10/18 file trong `src/features/*/components/` bỏ qua quy tắc này.
4. `docs/client-state.md:21` ghi *"chat draft -> `useState` (verified: `src/screens/wappi/workspace.tsx`)"*, nhưng code thật lưu draft trong singleton module `src/features/copilot/active-thread.ts` và **không xóa khi logout** (`ARCH-01`).
5. `docs/client-state.md:22,269` bỏ sót `src/stores/snackbar-store.ts` khỏi bảng store và ghi *"no store has a migration"* dù `preferences-store.ts` đang ở `version: 2` có `migrate`.
6. `docs/data-fetching.md:3,33` ghi *"Every feature calls it through its own `src/features/<name>/api.ts`"* và *"gate screen polling with `useIsFocused()`"*, nhưng code có `auth/hooks/use-forgot-password.ts`, `privacy/export.ts` gọi thẳng `apiClient` và `src/hooks/use-screen-focused.ts` viết lại `useIsFocused()`.
7. `docs/components.md:78,89,223` cấm override `className` size/padding trên `Button`, cấm boolean prop đổi hình thức và yêu cầu `withUniwind` đúng 1 lần/thư viện — code vi phạm ở `sheet-header.tsx:41`, 4 component boolean prop, và 4 lần `withUniwind(SymbolView)` / 3 lần `withUniwind(Image)`.

---

## 4. Ma trận đối chiếu 13 Feature

| Feature | `api.ts` | `schemas.ts` | `queries.ts` + key factory | `homeId` trong key | `hooks/` | `components/` | File gốc khác (prod) | Ghi chú lệch chuẩn |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `alerts` | Có | Có *(chứa formatter)* | Có (`alertsKeys`) | Có *(thừa `daily`)* | 1 (`use-alert-mutations`) | 4 *(1 shared nhầm)* | 3 (`presentation`, `sources`, `templates`) | 3 file test tên mồ côi; `networkMode: 'always'` |
| `auth` | **Không** | Không | Không | N/A | **6 file nhỏ** | 0 | 2 (`auth-error`, `guest`) | Gọi `apiClient` trong hook; hardcode key `profile` |
| `billing` | Có | Có *(lặp với `devices`)* | Có (`billingKeys`) | **Không** | 1 (`use-billing-day`) | 2 *(1-screen)* | 1 (`forecast`) | Alias thừa `currentBillQuery`; nhốt `useVietnamDay` |
| `copilot` | Có *(screen gọi thẳng)* | Có | Có (`copilotKeys`) | Có | 3 | 8 *(1 shared app)* | **14 file phẳng!** | `active-thread.ts` không reset khi logout; `replies.ts` 1 dòng |
| `devices` | Có | Có *(lặp với `billing`)* | Có (`devicesKeys`) | **Không** | 0 | 3 *(2 là 1-screen)* | 4 (`fixtures`, `forecast-math`, `power-runs`, `pricing`) | `pricing.ts` sai tên; math import `@/components/*` |
| `energy` | Có | Có | Có (**thiếu `energyKeys`**) | Có *(thừa `daily`/`day`)* | 0 | 0 | 2 (`activity`, `usual`) | Thiếu key factory |
| `household` | Có *(`z.unknown`)* | Có | Có (`householdKeys`) | Một phần (`members`) | 5 | 0 | 3 (`fixtures`, `home-loading`, `members`) | `home-loading.ts` (5d), `members.ts` (10d) |
| `notifications` | Có *(screen gọi thẳng)* | Có *(snake_case)* | Có (`notificationKeys`) | Không *(user-scoped)* | 3 | 0 | 2 (`inbox`, `push-inbox`) | Key `permissionKey` nằm trong hook; route hardcode trong `inbox.ts` |
| `plan` | Có | Có *(camelCase)* | Có (`planKeys`) | Có | 1 (`use-plan-mutations`) | 1 *(1-screen)* | 2 (`math`, `presentation`) | `math.ts` dùng snake_case + 3 hàm chết; `networkMode: 'always'` |
| `privacy` | Có *(`z.unknown`)* | Có *(chứa grouping + lặp)* | Có (`privacyKeys`) | **Không** | 1 (`use-privacy-actions`) | 0 | 2 (`export`, `privacy-error`) | `export.ts` gọi thẳng `apiClient`; hardcode key 6 feature khác |
| `profile` | Có | Có *(snake_case)* | Có (`profileKeys`) | N/A *(user-scoped)* | **5** *(bọc `useMe` 1d)* | 0 | 2 (`delete-account-error`, `step-up-error`) | `pictureQuery` nằm trong hook; duy nhất feature bọc `useQuery` |
| `stats` | Có *(lặp endpoint)* | Có *(lặp schema)* | Có (`statsKeys`) | **Nửa có, nửa không** | 0 | 0 | 4 (`cohort`, `days`, `expected`, `rooms`) | `power`/`powerRanges` có `homeId`, `daily`/`cohort`/`roomDevices` không |
| `weather` | Có | Có | Có (`weatherKeys`) | Có | 0 | 0 | 1 (`mood`) | **Gọn và sạch nhất trong 13 feature** |

---

## 5. Chi tiết các phát hiện

### 5.1. Kiến trúc & Ranh giới tầng (`ARCH-*`)

#### `ARCH-01` — MUST
- **Vị trí:** `src/features/copilot/active-thread.ts:8-76`, `src/lib/session.ts:36-41`
- **Quy tắc bị vi phạm:** `docs/client-state.md` §2 (`src/features/<name>/store.ts`), §6 ("User-scoped (session, drafts, push prompt) -> Reset to initial state... A user-scoped store exposes `reset()` and a logout function calls every `reset`"); `docs/architecture.md:24`.
- **Vấn đề:** `copilotThreads` lưu state theo người dùng (`activeId` và `drafts` cho từng `homeId`) nhưng lại tự viết pub/sub thủ công (`Set<() => void>` + `useSyncExternalStore`) thay vì Zustand, đặt tên là `active-thread.ts` thay vì `store.ts`, và **nghiêm trọng nhất: `copilotThreads.reset()` không bao giờ được gọi trong production** (chỉ gọi ở `src/screens/wappi/wappi.test.tsx:47`). Khi đăng xuất hoặc chuyển tài khoản trên cùng thiết bị, `clearUserScope()` trong `src/lib/session.ts` không xóa `copilotThreads`, làm rò rỉ draft/thread ID sang phiên mới.
- **Cách sửa cụ thể:**
  1. Đổi `src/features/copilot/active-thread.ts` thành Zustand store tại `src/features/copilot/store.ts` (`useCopilotStore` dùng `create<CopilotState>()(...)`, giữ `reset: () => set(store.getInitialState())`).
  2. Thêm cơ chế đăng ký cleanup trong `src/lib/session.ts` (ví dụ `registerUserScopeReset(fn)` để không vi phạm boundary `lib -> features`) và đăng ký `() => useCopilotStore.getState().reset()` từ `src/app/_layout.tsx` (hoặc gọi trực tiếp từ `useSignOut`/`useSessionGate`). Viết test chứng minh `clearUserScope()` reset sạch draft của Wappi.

#### `ARCH-02` — MUST
- **Vị trí:** `src/features/auth/hooks/use-account-action.ts:17-18`, `src/features/privacy/hooks/use-privacy-actions.ts:36-47`
- **Quy tắc bị vi phạm:** `AGENTS.md`, `eslint.boundaries.js`, `docs/architecture.md:44` ("Cross-feature composition happens in `src/screens` or in routes, never inside a feature"), `wattprint-nextjs/docs/project-structure.md` §4.
- **Vấn đề:** Để lách lỗi ESLint cấm feature import feature khác, hai hook đã hardcode trực tiếp mảng `queryKey` của feature khác:
  - `use-account-action.ts:17-18` hardcode `['profile', 'me']` và `['profile', 'account']`.
  - `use-privacy-actions.ts:37-46` hardcode chi tiết nội bộ key của **6 feature khác** (`energy`, `plan`, `alerts`, `billing`, `devices`, `stats`, thậm chí kiểm tra `scope !== 'power' && scope !== 'power-ranges'`).
  Bất kỳ thay đổi nào ở key factory của các feature kia sẽ làm cache không bị invalidate âm thầm (đặc biệt nguy hiểm sau thao tác xóa lịch sử dữ liệu ở `useEraseHistory`).
- **Cách sửa cụ thể:**
  1. Bỏ lời gọi `invalidateQueries(['profile', ...])` khỏi `src/features/auth/hooks/use-account-action.ts`; thực hiện invalidate bằng `profileKeys.me` và `profileKeys.account` ngay tại `src/screens/settings/account.tsx` (nơi được phép import cả `auth` và `profile`).
  2. Tách predicate xóa cache đa feature ra khỏi `src/features/privacy/hooks/use-privacy-actions.ts`, đưa sang helper ở `src/screens/settings/privacy.tsx` (hoặc `src/screens/settings/reset-erased-queries.ts`) sử dụng các key factory chuẩn (`energyKeys`, `planKeys`, `alertsKeys`, `billingKeys`, `devicesKeys`, `statsKeys`) truyền vào qua `onSuccess` hoặc callback `onErased`.

#### `ARCH-03` — MUST
- **Vị trí:** `src/features/auth/hooks/use-forgot-password.ts:11-16`, `src/features/privacy/export.ts:17-21`, `src/lib/session.ts:161-176`
- **Quy tắc bị vi phạm:** `docs/architecture.md:18` ("`api.ts`: fetch + Zod parse; the only caller of the http client"), `docs/data-fetching.md:3,29`.
- **Vấn đề:** Ba nơi gọi `apiClient.request` trực tiếp bên ngoài `<feature>/api.ts`:
  - `src/features/auth/` không có file `api.ts`; `use-forgot-password.ts` gọi thẳng `apiClient.request('/users/password-reset', ...)`.
  - `src/features/privacy/export.ts` gọi thẳng `apiClient.request` cho 4 endpoint (`/homes/current`, `/users/me`, `/users/me/preferences`, `/users/me/consents`) trong khi cùng feature đã có `privacy/api.ts`.
  - `src/lib/session.ts` gọi thẳng `PUT`/`DELETE /notifications/devices` với schema inline `z.undefined()`.
- **Cách sửa cụ thể:**
  1. Tạo `src/features/auth/api.ts` chứa `requestPasswordReset(email: string)` và gọi từ `useForgotPassword`.
  2. Chuyển 4 lời gọi `apiClient.request` trong `src/features/privacy/export.ts` vào `src/features/privacy/api.ts` (ví dụ `fetchExportHome`, `fetchExportProfile`, `fetchExportPreferences`, `fetchExportConsents`), để `export.ts` chỉ điều phối `Promise.all` + ghi file + `Sharing.shareAsync`.
  3. Với `/notifications/devices` trong `src/lib/session.ts`: do `lib` bị cấm import `features`, tách hàm `putPushDevice`/`deletePushDevice` sang `src/lib/push-device.ts` (cạnh `createPushDevice`) và ghi nhận rõ ngoại lệ này trong `docs/data-fetching.md`.

#### `ARCH-04` — SHOULD
- **Vị trí:** `src/components/eyebrow-card.tsx:1,26`, `src/features/copilot/components/widget-view.tsx:2,180,210,230,267,290`, `src/features/copilot/widget-links.ts:1-28`, `src/features/notifications/inbox.ts:7-27`
- **Quy tắc bị vi phạm:** `wattprint-nextjs/docs/project-structure.md` §1 ("Route-Agnostic Features: Features know nothing about URLs, route params, or route structures"), `docs/components.md` §4 & §8.
- **Vấn đề:** Component dùng chung (`EyebrowCard`) và feature (`copilot`, `notifications`) import trực tiếp `expo-router` hoặc hardcode toàn bộ cây đường dẫn `/plan/new`, `/stats/peers`, `/stats/standby`, `/alerts`, `/money`, `/devices`. Đổi cấu trúc route trong `src/app/` sẽ kéo theo sửa cả `src/components/` lẫn `src/features/`.
- **Cách sửa cụ thể:**
  1. `src/components/eyebrow-card.tsx`: thay `href?: Href` bằng `onPress?: () => void` (hoặc `action?: ReactNode`), bỏ import `expo-router`.
  2. `src/features/copilot/components/widget-view.tsx`: nhận callback `onNavigate: (href: Href) => void` (hoặc domain target) từ `src/screens/wappi/chat-thread.tsx`.
  3. Tách bảng ánh xạ domain target -> Expo route từ `copilot/widget-links.ts` và `notifications/inbox.ts` về một điểm tập trung tại `src/lib/routes.ts` (hoặc tầng `src/screens/`), để feature chỉ làm việc với domain target (`'alerts' | 'bill' | 'plan' | 'stats'`).

#### `ARCH-05` — SHOULD
- **Vị trí:** `src/features/billing/forecast.ts:1`, `src/features/devices/forecast-math.ts:1`, `src/features/devices/power-runs.ts:1`
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `wattprint-nextjs/docs/project-structure.md` §4 (tách domain logic thuần khỏi UI components).
- **Vấn đề:** Các file tính toán domain trong `features/` đang import ngược type từ `@/components/line-chart` (`LineBandPoint`) và `@/components/bar-chart` (`Bar`), đồng thời `buildDeviceDailyBars`, `buildForecastChart`, `buildPowerChartData` trực tiếp tạo object khớp props UI chart. Nếu đổi thư viện/API biểu đồ ở `src/components/`, các file math domain bị ảnh hưởng dây chuyền.
- **Cách sửa cụ thể:** Tách phần chuyển đổi sang props UI chart ra tầng screen (ví dụ `src/screens/money/forecast-chart-adapter.ts`, `src/screens/devices/device-chart-adapter.ts`), hoặc định nghĩa domain type độc lập (`BandPoint`, `DailyBarPoint`) trong feature math thay vì import từ `@/components/*`.

#### `ARCH-06` — SHOULD
- **Vị trí:** `src/features/copilot/api.ts:60,80,110,121` (gọi trực tiếp từ `src/screens/wappi/voice.tsx:13` và `src/screens/wappi/workspace.tsx:36`); `src/features/notifications/api.ts:23` (gọi trực tiếp từ `src/screens/app-header/push-notifications.tsx:21`)
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `wattprint-nextjs/docs/project-structure.md` §5 ("The page never touches `server.ts` or the backend").
- **Vấn đề:** Ba màn hình bỏ qua tầng `queries.ts`/`hooks/` để gọi thẳng các hàm HTTP trong `features/*/api.ts` (`readAnswer`, `speakPart`, `streamChat`, `transcribe`, `markInboxRead`), làm logic mạng/abort/invalidate bị rải sang `src/screens/`.
- **Cách sửa cụ thể:** Bọc `readAnswer`, `speakPart`, `transcribe`, `streamChat` vào hook chuyên biệt trong `src/features/copilot/hooks/` (ví dụ `use-voice-session.ts` và `use-read-answer.ts`); trong `push-notifications.tsx`, đi qua hàm wrapper/hook trong `src/features/notifications/hooks/` (hoặc truyền vào `watchPushInbox` qua một hook `usePushInboxSync` nằm trong `src/features/notifications/hooks/`).

#### `ARCH-07` — SHOULD
- **Vị trí:** `src/features/alerts/components/alert-feedback.tsx:6,44`, `src/features/alerts/components/alert-sheet.tsx:20,135`, `src/features/notifications/hooks/use-push-permission.ts:6,31,35,37`
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`state-decouple-implementation`), `docs/components.md` §6.
- **Vấn đề:** UI component (`AlertFeedback`, `AlertSheet`) và data/permission hook (`usePushPermission`) tự gọi `showSnackbar(...)` từ global store (riêng `AlertFeedback` và `AlertSheet` còn tự gọi `useAlertFeedback`/`useMarkSeen` bên trong). Điều này trói cứng UI vào cơ chế thông báo toàn cục và làm giảm khả năng tái sử dụng/kiểm thử độc lập.
- **Cách sửa cụ thể:** Thêm prop `onError?: (error: unknown) => void` (và tốt hơn là truyền `onMarkSeen`/`onFeedback` từ screen hoặc provider) cho `AlertSheet`/`AlertFeedback`; đổi `usePushPermission` trả về trạng thái/kết quả hành động (`'granted' | 'blocked' | 'failed'`) để screen tự gọi `showSnackbar`.

---

### 5.2. Tổ chức, Phân vị & Đặt tên (`PLACE-*`)

#### `PLACE-01` — MUST
- **Vị trí:**
  - `src/features/copilot/`: 14 file non-core nằm phẳng ở gốc (`active-thread.ts`, `audio.ts`, `chart.ts`, `history.ts`, `live-answer.ts`, `live-speech.ts`, `moods.ts`, `privacy.ts`, `replies.ts` — **1 dòng**, `stream.ts`, `text.ts`, `voice-errors.ts`, `wappi.avatar.json`, `widget-links.ts`)
  - `src/features/devices/pricing.ts:1-86` (75/86 dòng không phải pricing: sort/filter/notFound/tipKey)
  - `src/features/profile/delete-account-error.ts:1-17` và `step-up-error.ts:1-47` (tách lẻ 2 file lỗi nhỏ trong cùng 1 domain)
  - `src/features/household/home-loading.ts:1-5` và `members.ts:1-10` (2 file quá nhỏ 5–10 dòng ở gốc)
  - `src/features/alerts/{device-event.test.ts,recent.test.ts,watch-input.test.ts}` (3 file test tên không khớp file nguồn nào)
- **Quy tắc bị vi phạm:** `docs/architecture.md:18-25` (cấu trúc chuẩn feature; file đặt tên đúng vai trò; test colocated theo tên file nguồn), `expo-project-structure` ("put `format-date.test.ts` next to `format-date.ts` so tested files are obvious at a glance").
- **Vấn đề:** Gốc các feature bị biến thành ngăn kéo chứa đủ loại file nhỏ/lớn lẫn lộn — nặng nhất là `copilot/` với 28 file (17 prod + 11 test) cùng một cấp; `devices/pricing.ts` gây hiểu nhầm nghiêm trọng vì 87% nội dung là list/filter/tip/error; `alerts/` có 3 file test mồ côi (`device-event.test.ts` test `api.ts`, `recent.test.ts` test `queries.ts`, `watch-input.test.ts` test `templates.ts`).
- **Cách sửa cụ thể:**
  1. `src/features/copilot/`: giữ `api.ts`, `schemas.ts`, `queries.ts`, `store.ts` ở gốc; gom phần còn lại vào thư mục con theo miền:
     - `voice/`: `audio.ts`, `live-speech.ts`, `voice-errors.ts` (+ test)
     - `chat/`: `stream.ts`, `live-answer.ts`, `text.ts`, `history.ts`, `privacy.ts` (+ test)
     - `widgets/`: `chart.ts`, `widget-links.ts` (+ test)
     - Xóa `replies.ts` (1 dòng), chuyển `suggestions` vào `src/screens/wappi/workspace.tsx`.
  2. `src/features/devices/pricing.ts`: đổi tên thành `src/features/devices/device-helpers.ts` (hoặc tách phần list/tip sang `device-list.ts` và giữ `annualDeviceCost` riêng).
  3. `src/features/profile/`: gộp `delete-account-error.ts` và `step-up-error.ts` thành `src/features/profile/errors.ts` (+ `errors.test.ts`).
  4. `src/features/household/`: gộp `home-loading.ts` (5 dòng) vào `api.ts` hoặc `errors.ts`; gộp `members.ts` (10 dòng) vào `src/screens/settings/home.tsx` (chỉ có duy nhất 1 nơi dùng!).
  5. `src/features/alerts/`: gộp `device-event.test.ts` vào `api.test.ts`, đổi `recent.test.ts` thành `queries.test.ts`, gộp `watch-input.test.ts` vào `templates.test.ts`.

#### `PLACE-02` — MUST
- **Vị trí:**
  - `src/features/alerts/components/number-stepper.tsx:8-46` (dùng ở `src/screens/alerts/add-watch-sheet.tsx` VÀ `src/screens/plan/new.tsx`)
  - `src/features/billing/hooks/use-billing-day.ts:9-32` (`useVietnamDay` dùng ở 6 screen thuộc 4 miền: `activity`, `money`, `now`, `plan`)
  - `src/features/copilot/components/wappi-avatar.tsx:38-193` (+ `wappi-skia.tsx`, `wappi.avatar.json`, `moods.ts` — dùng ở 7 screen thuộc 6 miền: `alerts`, `auth`, `money`, `no-home`, `notifications`, `wappi`)
- **Quy tắc bị vi phạm:** `docs/architecture.md:42`, `docs/components.md` §8 ("extract to shared (`src/components`, `src/lib`) only when a second feature needs it"), `wattprint-nextjs/docs/project-structure.md` §3.1 & §6 (`Wappi avatar` được đưa lên `packages/ui-patterns`).
- **Vấn đề:** Ba thành phần đã thực sự được dùng chéo 2–6 miền khác nhau nhưng vẫn bị kẹt trong 1 feature:
  - `NumberStepper` là control tăng/giảm số thuần túy, bị nhốt trong `features/alerts/components/` và hardcode i18n `alerts.add.decrease`/`alerts.add.increase` ngay cả khi đang render trên màn hình tạo kế hoạch `plan/new.tsx`.
  - `useVietnamDay` là hook đồng hồ theo ngày Việt Nam (00:00 ICT), không liên quan gì tới billing, nhưng bị đặt trong `features/billing/hooks/use-billing-day.ts`.
  - `WappiAvatar` là mascot toàn ứng dụng (hiện trên sign-in, no-home, alerts, money, notifications, wappi), tương tự Next.js đã phải đưa ra shared UI.
- **Cách sửa cụ thể:**
  1. Chuyển `src/features/alerts/components/number-stepper.tsx` -> `src/components/number-stepper.tsx`; thay 2 key `alerts.add.*` bằng prop `decreaseLabel`/`increaseLabel` (hoặc common keys `common.decrease`/`common.increase`).
  2. Tách `useVietnamDay` từ `src/features/billing/hooks/use-billing-day.ts` -> `src/hooks/use-vietnam-day.ts`; giữ lại `useBillingCycleRefresh` tại `src/features/billing/hooks/use-billing-cycle-refresh.ts`.
  3. Chuyển `WappiAvatar` + `WappiSkia` + `wappi.avatar.json` sang `src/components/wappi-avatar/` (`index.tsx`, `wappi-skia.tsx`, `wappi.avatar.json`, tách hằng `MOODS`/`GESTURES` dùng chung sang `moods.ts` cạnh đó, giữ `answerState` ở `src/features/copilot/chat/moods.ts`).

#### `PLACE-03` — SHOULD
- **Vị trí:**
  - `src/components/screen-header.tsx:12-33` (chỉ dùng 1 nơi: `src/screens/wappi/index.tsx`)
  - `src/components/floating-tab-bar.tsx:50-118` (chỉ dùng 1 nơi: `src/app/(app)/(tabs)/_layout.tsx`; hardcode tab names và `require('../../assets/images/wappi-idle.png')`)
  - `src/components/snackbar.tsx:18-48` (app-shell host, chỉ dùng ở 2 root layouts `src/app/(app)/_layout.tsx` và `src/app/(auth)/_layout.tsx`)
  - `src/components/action-icons.tsx:1-53` (chỉ dùng 1 nơi: `src/components/states/error-state.tsx`)
  - `src/lib/share-geometry.ts:1-27` (chỉ dùng 1 nơi: `src/screens/now/device-mix.tsx`)
  - `src/lib/token-picture.ts:1-10` (chỉ dùng 1 nơi: `src/features/profile/hooks/use-my-picture.ts`)
  - `src/hooks/use-screen-focused.ts:1-14` (chỉ dùng 1 nơi: `src/screens/wappi/workspace.tsx`)
- **Quy tắc bị vi phạm:** `docs/architecture.md:42`, `docs/components.md` §8 (quy tắc second-feature), `wattprint-nextjs/docs/project-structure.md` §3.1 (`components/layout/` tách khỏi `components/shared/`), `docs/data-fetching.md:33` (dùng `useIsFocused()`).
- **Vấn đề:** Các thư mục toàn cục (`src/components`, `src/lib`, `src/hooks`) bị phình ra vì chứa file 1-nơi-dùng hoặc app-shell:
  - `screen-header.tsx` chỉ phục vụ đúng `wappi/index.tsx`.
  - `floating-tab-bar.tsx` và `snackbar.tsx` là App-Wide Shell (`layout`), không phải component tái sử dụng chung; `floating-tab-bar.tsx` còn hardcode trực tiếp tên 5 tab và asset Wappi.
  - `share-geometry.ts` là thuật toán treemap riêng của thẻ `device-mix.tsx` ở màn hình Now.
  - `token-picture.ts` chỉ lấy 1 claim từ JWT cho duy nhất `use-my-picture.ts`.
  - `use-screen-focused.ts` tự viết lại `useIsFocused()` có sẵn của `@react-navigation/native` bằng `useFocusEffect` + `useState` + `useCallback`.
- **Cách sửa cụ thể:**
  1. Chuyển `src/components/screen-header.tsx` (+ test) về `src/screens/wappi/screen-header.tsx`.
  2. Tạo thư mục `src/components/layout/` (theo chuẩn `wattprint-nextjs`) để chứa `floating-tab-bar.tsx` và `snackbar.tsx` (tách rõ app-shell khỏi shared UI).
  3. Xóa `src/components/action-icons.tsx`, chuyển `RetryIcon` vào `src/components/states/error-state.tsx` (hoặc `src/components/ui/icon`).
  4. Chuyển `src/lib/share-geometry.ts` (+ test) về `src/screens/now/treemap.ts`.
  5. Xóa `src/lib/token-picture.ts`; đọc claim `picture` qua helper JWT chung (`DUP-03`) ngay trong `src/features/profile/queries.ts`.
  6. Xóa `src/hooks/use-screen-focused.ts` và thay bằng `useIsFocused()` từ `@react-navigation/native` (cần kiểm bằng `wappi.test.tsx` khi push route stack `/wappi/voice` lên trên tab).

#### `PLACE-04` — SHOULD
- **Vị trí:**
  - `src/features/billing/components/range-bar.tsx` (1 nơi: `screens/money/forecast-summary.tsx`)
  - `src/features/billing/components/tier-ladder.tsx` (1 nơi: `screens/money/index.tsx`)
  - `src/features/devices/components/device-forecast-card.tsx` (1 nơi: `screens/devices/detail.tsx`)
  - `src/features/devices/components/device-tip-card.tsx` (component 1 nơi: `screens/devices/detail.tsx`)
  - `src/features/plan/components/plan-action-pick.tsx` (1 nơi: `screens/plan/new.tsx`)
  - `src/features/alerts/components/device-anomaly-alerts.tsx` (1 nơi: `screens/devices/detail.tsx`)
  - `src/features/alerts/components/alert-feedback.tsx` (1 nơi nội bộ: `alerts/components/alert-sheet.tsx`)
  - `src/features/copilot/components/{recording-bar,streaming-text,voice-mode,widget-view,widget-charts,voice-icon,wappi-skia}.tsx` (mỗi file trừ `voice-icon` chỉ dùng bởi 1 screen hoặc 1 component cha nội bộ)
- **Quy tắc bị vi phạm:** `docs/architecture.md:43` ("feature-prefixed components (`<feature>-row.tsx`)"), `docs/components.md` §8 ("Used once, inside one screen -> Keep inline or a local function in the screen file; Used by several screens of one feature -> `src/features/<name>/components/<name>-thing.tsx`"), `wattprint-nextjs/docs/project-structure.md` §3.1 (Page-Local vs Feature-Domain).
- **Vấn đề:** Phân bổ UI giữa `src/screens/<name>/` và `src/features/<name>/components/` không có tiêu chí nhất quán: cùng màn hình Wappi nhưng `composer.tsx`, `chat-thread.tsx`, `conversation-sheet.tsx` nằm ở `src/screens/wappi/` còn `recording-bar.tsx`, `streaming-text.tsx`, `voice-mode.tsx`, `widget-view.tsx` lại nằm ở `src/features/copilot/components/` dù chỉ dùng trên đúng 1 màn hình. Ngoài ra 10/18 file trong `features/*/components/` không có prefix tên feature.
- **Cách sửa cụ thể:** Áp dụng dứt khoát quy tắc của `docs/components.md` §8 và Next.js §3.1:
  - Chuyển các UI chỉ gắn với 1 screen về cạnh screen đó: `range-bar.tsx` & `tier-ladder.tsx` -> `src/screens/money/`; `device-forecast-card.tsx` & `device-tip-card.tsx` -> `src/screens/devices/` (sau khi tách `adviceLabel` ở `FEAT-04`); `plan-action-pick.tsx` -> `src/screens/plan/`; `recording-bar.tsx`, `streaming-text.tsx`, `voice-mode.tsx`, `widget-view.tsx`, `widget-charts.tsx` -> `src/screens/wappi/`.
  - Với các component domain thực sự dùng ở ≥2 screen (như `alert-sheet.tsx`, `device-not-found.tsx`, `copilot-voice-icon.tsx`, `device-anomaly-alerts.tsx` nếu tái dùng), giữ trong `src/features/<name>/components/` và thống nhất prefix `<feature>-*` (hoặc cập nhật `docs/architecture.md` bỏ yêu cầu prefix nếu team chọn tên ngắn).

#### `PLACE-05` — MINOR
- **Vị trí:** `src/lib/{auth-client,auth-redirect,auth-service,auth-token,legacy-auth-storage,pkce,session}.ts`, `src/lib/nav-theme.ts:25`, `src/lib/pricing.ts:17-37`, `src/components/spacing.ts:1-4`
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `wattprint-nextjs/docs/project-structure.md` §2 (phân nhóm rõ vai trò trong `lib/` và `components/`).
- **Vấn đề:**
  - 7 file auth nằm phẳng rải rác trong `src/lib/` (14 file nếu tính cả test) làm `src/lib/` khó quét nhanh.
  - `toCssColor` là hàm tiện ích Uniwind dùng bởi 5 file (biểu đồ + theme) nhưng bị giấu trong `nav-theme.ts`.
  - `planTariff` trong `src/lib/pricing.ts` là hàm chuyển đổi snake_case đặc thù cho `plan` (chỉ có 4 chỗ gọi đều để truyền vào `planProgress`).
  - `src/components/spacing.ts` chỉ xuất 2 hằng chuỗi class layout (`SCREEN`, `TAB_SCREEN`), không phải component.
- **Cách sửa cụ thể:** Gom 6 file auth phụ vào `src/lib/auth/` (`client.ts`, `service.ts`, `token.ts`, `pkce.ts`, `redirect.ts`, `legacy-storage.ts`, giữ `session.ts` ở `src/lib/session.ts` hoặc `src/lib/auth/session.ts`); tách `toCssColor` ra `src/lib/css-color.ts`; đưa `planTariff` về `src/features/plan/math.ts` (hoặc xóa sau khi chuẩn hóa `FEAT-03`); chuyển `src/components/spacing.ts` sang `src/components/layout/spacing.ts` (hoặc `src/skin/layout.ts`).

---

### 5.3. API Component theo Composition Patterns (`COMP-*`)

#### `COMP-01` — MUST
- **Vị trí:** `src/components/list-group.tsx:88-224`
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`architecture-compound-components`, `patterns-children-over-render-props`), `docs/components.md` §2 & §4 ("never as `icon` or `subtitle` props where a child works").
- **Vấn đề:** `ListRow` là component nguyên khối phình to tới **16 props** (`icon`, `leading`, `title`, `titleWeight`, `subtitle`, `subtitleLines`, `subtitleTone`, `value`, `trailing: 'chevron' | 'none' | ReactNode`, `size`, `tone`, `onPress`, `disabled`, `accessibilityLabel`, `testID`, `className`). Prop `icon?: ElementType` trùng vai trò với `leading?: ReactNode`; `trailing` trộn lẫn string literal (`'chevron' | 'none'`) với `ReactNode`; component tự rẽ nhánh `if (onPress)` trả `<Pressable>` vs `<View>`. `ListGroup` dùng `Children.toArray` kết hợp `key={index}`.
- **Cách sửa cụ thể:**
  1. Tách `ListRow` thành bộ compound parts trong `src/components/list-group/` (`index.tsx` hoặc giữ file): `ListGroup`, `ListRow` (static `<View>`), `ListRowButton` (interactive `<Pressable>`), `ListRowIcon`, `ListRowBody`/`ListRowTitle`/`ListRowSubtitle`, `ListRowValue`, `RowChevron` — hoặc ở bước trung gian tối thiểu: xóa prop `icon` (luôn dùng `leading`), đổi `trailing` chỉ nhận `ReactNode` (truyền `<RowChevron />` tường minh), và bỏ các prop style lặt vặt (`titleWeight`, `subtitleTone`) bằng slot/children.
  2. Trong `ListGroup`, dùng `isValidElement(child) && child.key != null ? child.key : index` thay vì ép `key={index}`.

#### `COMP-02` — MUST
- **Vị trí:** `src/components/sheet-header.tsx:9-58` (đặc biệt dòng 39-53)
- **Quy tắc bị vi phạm:** `docs/components.md` §3 ("Not allowed at a call site: changing height, padding, text size or colour of a component that has `variant`/`size` for it... Keep the Android 48 dp touch target"), §4 ("Children and slots over `label` + `handler` props").
- **Vấn đề:**
  1. Dòng 40–41 viết `<Button className="h-10 w-10 rounded-full px-0" isDisabled>` — ghi đè trực tiếp height/width/padding của `Button` qua `className` (cấm tuyệt đối trong `docs/components.md` §3) và giảm kích thước xuống 40×40 dp thay vì `size="icon"` (48×48 dp).
  2. Dùng bộ prop `onConfirm` + `confirmLabel` + `busy` (cặp label+handler kèm cờ boolean `busy`), không nhất quán với `DetailHeader` (`src/components/detail-header.tsx:17`) vốn dùng slot `trailing?: ReactNode`.
- **Cách sửa cụ thể:** Đổi `SheetHeader` nhận `trailing?: ReactNode` (giống `DetailHeader`) thay cho `onConfirm`/`confirmLabel`/`busy`. Tách một component nhỏ `SheetConfirmButton` (dùng `<Button size="icon">` cho cả trạng thái bình thường và `isDisabled` + `<ButtonSpinner />`) để các form sheet truyền vào slot `trailing`.

#### `COMP-03` — SHOULD
- **Vị trí:**
  - `src/components/headline.tsx:16-22` (`large?: boolean`)
  - `src/components/round-icon-button.tsx:8-22` (`bare?: boolean`)
  - `src/components/device-icon.tsx:65-105` (`on?: boolean`, kèm prop chết `color?: string`)
  - `src/components/snackbar.tsx:14-48` (`aboveTabBar?: boolean`)
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`architecture-avoid-boolean-props`, `patterns-explicit-variants`), `docs/components.md` §3 ("No boolean prop changes look or layout; use `variant`/`size` through `tva` or a separate named component").
- **Vấn đề:** 4 shared component dùng prop boolean để đổi màu nền, cỡ chữ hoặc layout bằng template string ternary thay vì khai báo variant/size tường minh qua `tva`.
- **Cách sửa cụ thể:**
  - `HeadlineEm`: chuyển `large?: boolean` thành `size?: 'default' | 'lg'` bằng `tva`.
  - `RoundIconButton`: chuyển `bare?: boolean` thành `variant?: 'default' | 'ghost'` bằng `tva`.
  - `DeviceIcon`: xóa prop chết `color` (`DEAD-01`), đưa cả `size` và `state?: 'idle' | 'active'` (thay `on?: boolean`) vào `tva`.
  - `SnackbarHost`: chuyển `aboveTabBar?: boolean` thành `placement?: 'bottom' | 'above-tab-bar'` (hoặc truyền `bottomOffset?: number`).

#### `COMP-04` — SHOULD
- **Vị trí:** `src/components/choice.tsx:23-88`
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`architecture-compound-components`, `state-context-interface`, `react19-no-forwardref`), `docs/components.md` §2 & §6.
- **Vấn đề:** `ChoiceGroup` và `ChoiceItem` được đặt tên theo cặp compound component nhưng không dùng Context chia sẻ state; mọi caller (`settings/account.tsx`, `settings/appearance.tsx`, `settings/home-edit-sheet.tsx`) phải tự lặp `selected={current === x}` và `onPress={() => onChange(x)}` cho từng `ChoiceItem`.
- **Cách sửa cụ thể:** Tạo `ChoiceContext` với interface `{ state: { value: string }, actions: { select: (v: string) => void } }`, đọc bằng `use(ChoiceContext)` của React 19 trong `ChoiceItem`. `ChoiceGroup<T extends string>` nhận `value: T` và `onChange: (v: T) => void`, còn `ChoiceItem` chỉ nhận `value`, `label`, `icon`.

#### `COMP-05` — SHOULD
- **Vị trí:** `src/features/copilot/components/widget-view.tsx:23,25-307`
- **Quy tắc bị vi phạm:** `vercel-composition-patterns` (`patterns-explicit-variants`), `docs/components.md` §3 & §8.
- **Vấn đề:** Một component 307 dòng gom cả 10 nhánh `switch (widget.kind)` kèm state cục bộ `showRest`, tự viết lại logic format tiền/kWh/W (trùng `alerts/schemas.ts`), gọi thẳng `router.push`, và tại dòng 23 phân loại thiết bị "Chưa phân bổ" bằng cách so sánh chuỗi hiển thị đã dịch: `label === 'Khác' || label === 'Other'` (dễ vỡ nếu đổi copy i18n).
- **Cách sửa cụ thể:** Tách thành thư mục `src/screens/wappi/widgets/` (cùng `PLACE-04`) gồm wrapper `widget-card.tsx` và các explicit variant component theo nhóm (`devices-widget.tsx`, `forecast-widget.tsx`, `plan-widget.tsx`, `watch-widget.tsx`, `query-chart-widget.tsx`, ...) kèm map điều phối theo `widget.kind`. Thay `isUnassigned(label)` bằng kiểm tra `slice.id` hoặc flag từ backend (cần kiểm contract API `/copilot/chat`).

#### `COMP-06` — MINOR
- **Vị trí:** `src/features/billing/components/tier-ladder.tsx:1,150`, `src/components/states/empty-state.tsx:3`, `src/components/states/error-state.tsx:2`, `src/components/states/preview-state.tsx:3`, `src/components/confirm-dialog.tsx:19`, `src/components/banner.tsx:21`, `src/components/list-group.tsx:113`, `src/skin/button.ts:17`
- **Quy tắc bị vi phạm:** `AGENTS.md`, `docs/components.md` §3 (dùng đồng nhất design system tokens & UI primitives).
- **Vấn đề:**
  1. `tier-ladder.tsx:150` dùng `<Text>` gốc của `react-native` và **quên lớp `font-sans`**, khiến nhãn số bậc thang hiển thị sai font hệ thống; `empty-state.tsx`, `error-state.tsx`, `preview-state.tsx` dùng `<Text>` gốc của RN lặp lại `font-sans text-foreground ...` thay vì `<Text>` của `@/components/ui/text`. *(Lưu ý: `headline.tsx` dùng `InlineText` cho nested inline span và `streaming-text.tsx` dùng `NativeText` cho `Animated.createAnimatedComponent` — 2 chỗ đó có lý do kỹ thuật hợp lệ.)*
  2. Tên mức trạng thái nguy hiểm/lỗi không thống nhất trên toàn UI kit: `Button`/`Badge` dùng `'destructive'`, `ConfirmDialog`/`ListRow` dùng `'danger'`, `Banner` dùng `'error'`.
- **Cách sửa cụ thể:** Thay `<Text>` của `react-native` trong `tier-ladder.tsx` và `src/components/states/{empty,error,preview}-state.tsx` bằng `@/components/ui/text`; thống nhất tên prop `tone`/`variant` dùng `'destructive'` (cho hành động phá hủy ở `ConfirmDialog`, `ListRow`) và `'error'` (cho thông báo lỗi ở `Banner`).

---

### 5.4. Tính nhất quán giữa các Feature (`FEAT-*`)

#### `FEAT-01` — MUST
- **Vị trí:** `src/features/billing/queries.ts:5-10`, `src/features/devices/queries.ts:5-8`, `src/features/stats/queries.ts:6-13`, `src/features/privacy/queries.ts:7-12`, `src/features/energy/queries.ts:1-23`, `src/features/notifications/hooks/use-push-permission.ts:8`, `src/features/profile/hooks/use-my-picture.ts:7-14`
- **Quy tắc bị vi phạm:** `docs/architecture.md:19-20`, `docs/data-fetching.md:29` ("`<feature>/queries.ts` holds the key factory and `queryOptions`; the key contains every variable `queryFn` uses").
- **Vấn đề:** Cách tổ chức `queries.ts` và query key không đồng nhất giữa 13 feature:
  - **Lệch `homeId`:** `alerts`, `copilot`, `energy`, `plan`, `weather` gắn `homeId` vào key; `billing`, `devices`, `privacy` (`kept`, `aiHome`) không gắn `homeId`; riêng `stats/queries.ts` lại mâu thuẫn trong chính nó (`power`/`powerRanges` có `homeId`, nhưng `daily`, `cohort`, `roomDevices` không có `homeId`).
  - **Thiếu key factory:** `src/features/energy/queries.ts` là feature duy nhất không export `energyKeys`.
  - **Key & queryOptions đặt lạc vào hook:** `notifications/hooks/use-push-permission.ts:8` tự khai báo `permissionKey` ngoài `notifications/queries.ts`; `profile/hooks/use-my-picture.ts:9` khai báo `pictureQuery` trong hook với comment *"the session pulls in the auth client, which every importer of the keys would load"* — nhưng thực tế `profile/queries.ts:3` **đã import `profile/api.ts` -> `session.ts` từ trước**, nên lý do trong comment không đúng.
- **Cách sửa cụ thể:**
  1. Thống nhất chuẩn key cho toàn bộ dữ liệu thuộc home: `[feature, homeId, ...]` ở `billing`, `devices`, `stats`, `privacy` (và giữ `[feature, ...]` cho dữ liệu user/public như `profile`, `notifications`, `provinces`, `demoHomes`).
  2. Export `energyKeys` trong `src/features/energy/queries.ts`.
  3. Chuyển `permissionKey` + `pushPermissionQuery` vào `src/features/notifications/queries.ts` và `pictureQuery` vào `src/features/profile/queries.ts`.

#### `FEAT-02` — SHOULD
- **Vị trí:** `src/features/billing/queries.ts:12-18`, `src/features/alerts/queries.ts:20-26,45-52`, `src/features/energy/queries.ts:7-17`
- **Quy tắc bị vi phạm:** `docs/data-fetching.md:29` ("the key contains every variable `queryFn` uses").
- **Vấn đề:**
  1. `billing/queries.ts:18` export 2 tên cho cùng một query (`export const currentBillQuery = runningBillQuery`), làm codebase chia đôi: 7 screen gọi `currentBillQuery`, 6 screen gọi `runningBillQuery`.
  2. `alertsQuery(homeId, daily)`, `recentAlertsQuery(homeId, daily)` và `overviewQuery(homeId, daily, day)` đưa `daily`/`day` vào `queryKey` dù `queryFn` không truyền tham số đó lên backend (`household/queries.ts:33` đã gọi `resetHomeQueries` khi home hạ quyền từ `hourly` -> `daily`). Cần kiểm thêm lý do giữ `daily` trong `alerts/recent.test.ts:5` trước khi bỏ.
- **Cách sửa cụ thể:** Chọn 1 tên thống nhất (`currentBillQuery`) và xóa alias còn lại ở `billing/queries.ts`; rà soát và bỏ tham số key dư thừa không dùng trong `queryFn` ở `alerts/queries.ts` và `energy/queries.ts` (hoặc ghi chú rõ cơ chế partition cache nếu cố tình giữ `day` để tự refetch qua nửa đêm).

#### `FEAT-03` — SHOULD
- **Vị trí:** `src/features/alerts/schemas.ts:130-145`, `src/features/privacy/schemas.ts:90-103`, `src/features/plan/math.ts:4-8,108-169`, `src/features/notifications/schemas.ts`, `src/features/privacy/schemas.ts`, `src/features/profile/schemas.ts`
- **Quy tắc bị vi phạm:** `docs/architecture.md:19` ("`schemas.ts`: Zod DTOs + inferred types"), `wattprint-nextjs/docs/project-structure.md` §3.
- **Vấn đề:**
  1. `alerts/schemas.ts` chứa `formatFigure` (UI formatting gọi `Intl.NumberFormat`), `privacy/schemas.ts` chứa `groupOutbound` (logic gom nhóm dữ liệu hiển thị).
  2. `plan/schemas.ts` chuyển DTO sang camelCase (`startOn`, `endOn`, `forecastKwh`, `deviceId`), nhưng `plan/math.ts` vẫn giữ kiểu snake_case port từ web (`from_kwh`, `to_kwh`, `price_per_kwh`, `start_on`, `end_on`, `stopped_at`, `device_id`), buộc `src/lib/pricing.ts` phải sinh thêm hàm cầu nối `planTariff` chuyển ngược camelCase -> snake_case!
  3. 3 feature (`notifications`, `privacy`, `profile`) trả thẳng DTO snake_case ra UI trong khi 8 feature khác (`alerts`, `billing`, `copilot`, `devices`, `household`, `plan`, `stats`, `weather`) đều viết mapper `to*()` sang camelCase.
- **Cách sửa cụ thể:** Di chuyển `formatFigure` -> `src/features/alerts/presentation.ts`; di chuyển `groupOutbound` -> `src/features/privacy/outbound.ts`; đổi `src/features/plan/math.ts` sang nhận camelCase `Tier`/`Plan` đồng nhất với `plan/schemas.ts` và xóa `planTariff` khỏi `src/lib/pricing.ts`. Thống nhất quy ước camelCase mapper (hoặc ghi rõ ngoại lệ cho DTO nhỏ) cho `notifications`, `privacy`, `profile`.

#### `FEAT-04` — SHOULD
- **Vị trí:**
  - `src/features/profile/hooks/{use-me.ts,use-account.ts,use-delete-account.ts}`
  - `src/features/auth/hooks/{use-account-action,use-forgot-password,use-reauthenticate,use-sign-in,use-sign-in-guest,use-sign-out}.ts`
  - `src/features/alerts/hooks/use-alert-mutations.ts:15,24,33,42,51` & `src/features/plan/hooks/use-plan-mutations.ts:9-10,26-27`
  - `src/features/household/api.ts:96,102,106` & `src/features/privacy/api.ts:50,57`
  - `src/features/privacy/queries.ts:30` vs `src/features/privacy/api.ts:44`
  - `src/features/alerts/components/alert-sheet.tsx:25-77` & `src/features/devices/components/device-tip-card.tsx:19-44`
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `docs/data-fetching.md`.
- **Vấn đề:** Sáu điểm lệch chuẩn giữa các feature khiến codebase thiếu đồng nhất:
  1. Chỉ duy nhất `profile` tạo hook wrapper 1 dòng `useMe = () => useQuery(meQuery())`, `useAccount`, `useSessions` — toàn bộ 12 feature kia để screen gọi `useQuery(...Query())` trực tiếp.
  2. `profile` tách `useDeleteAccount` (15 dòng) ra khỏi `use-account-mutations.ts`; `auth` tách 6 mutation nhỏ (7–26 dòng) thành 6 file, trong khi `alerts`, `plan`, `privacy`, `profile` gom mutations vào 1 file `use-<feature>-mutations.ts`.
  3. Chỉ `alerts` và `plan` đặt `networkMode: 'always'` (và `plan` đặt thừa `retry: false` dù `queryClient` đã cấu hình `mutations: { retry: 0 }`); 6 feature còn lại dùng mặc định TanStack Query (`networkMode: 'online'`), dẫn đến hành vi khi offline khác nhau giữa các màn hình.
  4. Các endpoint trả về 204/empty dùng `schema: z.unknown()` ở `household/api.ts` & `privacy/api.ts`, trong khi các feature khác dùng `schema: z.undefined()`.
  5. `privacy` xử lý `orNoHome` một chỗ trong `api.ts:44` (`fetchAiHome`), chỗ khác lại trong `queries.ts:30` (`keptQuery`).
  6. Hai file component `.tsx` export hàm pure presentation được nơi khác import (`alert-sheet.tsx` export `signalOf`, `signalLabel`, `rowTitle`, `excessMoney`; `device-tip-card.tsx` export `adviceLabel` cho 2 màn hình `plan` dùng).
- **Cách sửa cụ thể:**
  1. Xóa `use-me.ts`, `use-account.ts` (gọi `useQuery(meQuery())` trực tiếp như `homeQuery()`); gộp `use-delete-account.ts` vào `src/features/profile/hooks/use-account-mutations.ts`; gom 6 hook của `auth` vào `src/features/auth/hooks/use-auth-mutations.ts`.
  2. Quyết định thống nhất `mutations.networkMode` tại `src/lib/query-client.ts`, xóa `networkMode: 'always'` và `retry: false` rải rác trong `alerts`/`plan`.
  3. Đổi `schema: z.unknown()` -> `schema: z.undefined()` (cần kiểm HTTP status thực tế trả về từ backend cho 5 endpoint đó) ở `household/api.ts` và `privacy/api.ts`.
  4. Chuyển `orNoHome` của `fetchHomePrivacy` từ `privacy/queries.ts:30` vào `privacy/api.ts:40`.
  5. Chuyển `signalOf`/`signalLabel`/`rowTitle`/`excessMoney` từ `alert-sheet.tsx` sang `src/features/alerts/presentation.ts`; chuyển `adviceLabel` từ `device-tip-card.tsx` sang `src/features/devices/advice.ts`.

---

### 5.5. Trùng lặp mã nguồn (`DUP-*`)

#### `DUP-01` — MUST
- **Vị trí:**
  - Types trùng 100%: `src/features/billing/schemas.ts:220-270` vs `src/features/devices/schemas.ts:122-163` (`DeviceForecastDay`, `DeviceForecastFactor`, `DeviceForecastExplain`, `DeviceForecastAdvice`, `DeviceForecast`)
  - Logic trùng từng dòng: `src/features/billing/forecast.ts:257-276` (`weekTotals`, `versusUsual`) vs `src/features/devices/forecast-math.ts:30-52` (`forecastWeekTotals`, `forecastVersusUsual`)
  - Logic ngày trùng từng dòng: `src/features/billing/forecast.ts:121-125` (`monthBeforeIso`) vs `src/features/stats/days.ts:20-24` (`monthBefore`)
- **Quy tắc bị vi phạm:** `docs/architecture.md:42` (trích xuất lên shared khi feature thứ 2 cùng dùng), Single Source of Truth.
- **Vấn đề:** Do boundary cấm `billing`, `devices`, `stats` import lẫn nhau, các type và hàm tính toán bị copy-paste y nguyên sang feature khác. Bất kỳ thay đổi nào về ngưỡng `5%` của `versusUsual` hoặc thêm key mới vào `DeviceFactorKey`/`DeviceAdviceKey` phải sửa 2 nơi và rất dễ lệch.
- **Cách sửa cụ thể:**
  1. Đưa `monthBefore` vào `src/lib/format.ts` (hoặc `src/lib/vn-time.ts`) và dùng chung ở cả `billing/forecast.ts` và `stats/days.ts`.
  2. Đưa toàn bộ loại dữ liệu & math của device forecast về **một chủ sở hữu duy nhất**: hoặc chuyển `forecast-math.ts` + `DeviceForecastCard` về `src/features/billing/` (vì endpoint là `/billing/devices/forecast`), hoặc tách các kiểu thuần + `weekTotals`/`versusUsual`/`forecastBand` ra `src/lib/device-forecast.ts` để cả `billing` và `devices` dùng chung.

#### `DUP-02` — SHOULD
- **Vị trí:**
  - `withUniwind(SymbolView)` (4 bản): `src/components/device-icon.tsx:5`, `src/components/floating-tab-bar.tsx:12`, `src/features/copilot/components/voice-icon.tsx:4` *(và ngoài phạm vi tại `src/screens/now/weather-pill.tsx:22`)*
  - `withUniwind(Image)` (3 bản): `src/components/avatar.tsx:8`, `src/components/floating-tab-bar.tsx:13` *(và ngoài phạm vi tại `src/screens/auth/google-mark.tsx:5`)*
- **Quy tắc bị vi phạm:** `AGENTS.md:62-63` ("wrap third-party components with `withUniwind` once"), `docs/components.md` §8 ("`withUniwind` once in one file, reuse").
- **Vấn đề:** Cùng 2 component bên thứ 3 (`SymbolView` của `expo-symbols` và `Image` của `expo-image`) bị gọi `withUniwind(...)` lặp lại ở nhiều file khác nhau.
- **Cách sửa cụ thể:** Tạo `src/components/styled-symbol.tsx` (`export const StyledSymbol = withUniwind(SymbolView)`) và `src/components/styled-image.tsx` (`export const StyledImage = withUniwind(Image)`), rồi thay thế toàn bộ các bản `withUniwind(...)` rải rác.

#### `DUP-03` — SHOULD
- **Vị trí:**
  - Giải mã JWT payload (3 bản): `src/lib/auth-service.ts:29-37` (`subOf`), `src/lib/auth-token.ts:13-23` (`expiryMs`), `src/lib/token-picture.ts:2-10` (`pictureFrom`)
  - Chuyển đổi biến `useCSSVariable` (5 bản): `src/components/line-chart.tsx:70-71`, `src/features/copilot/components/widget-charts.tsx:14-15`, `src/features/billing/components/tier-ladder.tsx:42`, `src/hooks/use-nav-theme.ts:8-9`, `src/hooks/use-tab-bar-theme.ts:5-6`
- **Quy tắc bị vi phạm:** `docs/architecture.md:42` (trích xuất helper dùng chung).
- **Vấn đề:** Đoạn base64url decode `token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')` + `JSON.parse(atob(...))` lặp ở 3 file trong `src/lib/`; helper `asColor` / `asString` bọc `useCSSVariable` + `toCssColor` lặp ở 5 file.
- **Cách sửa cụ thể:** Tạo `src/lib/auth/jwt.ts` với `decodeJwtPayload(token: string): Record<string, unknown> | null` dùng chung cho `subOf`, `expiryMs` và `picture`; tạo `src/lib/css-color.ts` export `toCssColor`, `asCssColor`, `asTokenString` cho 3 chart và 2 theme hook.

#### `DUP-04` — SHOULD
- **Vị trí:**
  - Mốc giờ VN & hằng số `DAY`/`ICT` (9 file): `src/lib/format.ts:36`, `src/features/billing/forecast.ts:24,30`, `src/features/billing/hooks/use-billing-day.ts:19-20`, `src/features/energy/api.ts:6-8`, `src/features/devices/pricing.ts:83-84`, `src/features/copilot/history.ts:3-4,10`, `src/features/stats/days.ts:3-14`, `src/features/plan/math.ts:10`, `src/features/plan/presentation.ts:6`
  - Format ngày/giờ VN lặp `formatVnDayLabel`: `src/features/devices/power-runs.ts:63-70`, `src/features/stats/days.ts:43-56`, `src/features/alerts/sources.ts:41-55`
  - `DEVICE_SIGNALS` lặp 2 nơi: `src/features/alerts/presentation.ts:8` và `src/features/alerts/components/alert-sheet.tsx:24`
  - Endpoint & schema lặp giữa feature: `src/features/stats/api.ts:44-62,120-124,161-167` + `stats/schemas.ts:16-27,41-47` (gọi lại `/energy/overview`, `/energy/devices`, `/expected`); `src/features/privacy/api.ts:43-44,60-61` + `privacy/schemas.ts:45-67` (gọi lại `/homes/current`, `/homes/current/members`, lặp `exportProfileSchema` và `exportPreferencesSchema`)
- **Quy tắc bị vi phạm:** `docs/architecture.md`, `wattprint-nextjs/docs/project-structure.md` §1.
- **Vấn đề:** Công thức tính 00:00 giờ Việt Nam và `86_400_000` lặp lại bằng 3 biến thể ở 9 file; 3 feature tự viết lại formatter giờ/ngày thay vì gọi `formatVnDayLabel`; `stats` và `privacy` định nghĩa lại schema/API cho endpoint vốn thuộc `energy`, `devices`, `household`, `profile`, `notifications`.
- **Cách sửa cụ thể:**
  1. Gom `VN_DAY_MS`, `VN_HOUR_MS`, `vnMidnight(dayOrMs)`, `monthBefore(iso)` vào `src/lib/format.ts` (hoặc `src/lib/vn-time.ts`) và thay toàn bộ bản sao.
  2. Thay `formatVnTime`, `dayLabel`, `.toLocaleDateString` bằng `formatVnDayLabel`.
  3. Dùng chung 1 hằng `DEVICE_SIGNALS` trong `src/features/alerts/presentation.ts` (khi chuyển `signalOf` về `presentation.ts` ở `FEAT-04`).
  4. Rà soát ở tầng screen `src/screens/stats/rooms.tsx` xem có thể dùng lại `devicesQuery()` từ `features/devices` thay vì `stats/api.ts` phải duy trì `fetchRoomDevices` + `statsDeviceReadSchema` riêng (cần kiểm liệu có khác trường nào không: thực tế `statsDeviceReadSchema` là tập con 100% của `deviceReadSchema`!).

---

### 5.6. Code chết & Export thừa (`DEAD-*`)

#### `DEAD-01` — MUST
- **Vị trí:**
  - `src/components/action-icons.tsx:20-53`: `SignOutIcon`, `MailIcon`, `actionIcons.mail`, `actionIcons.refresh`, `actionIcons.signOut` (chỉ có `actionIcons.retry` được dùng ở `src/components/states/error-state.tsx:37`).
  - `src/components/device-icon.tsx:68,73,88-101`: prop `color?: string` và nhánh render `<View style={{ backgroundColor: color }} />` / `{ tintColor: color }` — **0 caller trong cả production lẫn test**.
  - `src/components/banner.tsx:22,62,68`: `BannerIconName` và prop `icon?: BannerIconName` — **0 caller trong production** (`banner.test.tsx:23` chỉ truyền `icon="success"` trùng với `tone="success"`).
  - `src/features/plan/math.ts:79-82` (`measurable`), `132-163` (`measuredBy`), `166-170` (`plannedDevices`) — **0 caller trong production** (chỉ được import bởi `plan/math.test.ts`).
- **Quy tắc bị vi phạm:** YAGNI / Clean codebase (không giữ API/hàm chết gây nhiễu và phình bề mặt bảo trì).
- **Cách sửa cụ thể:** Xóa `SignOutIcon`, `MailIcon`, `refresh` (chuyển `RetryIcon` vào `error-state.tsx` và xóa `action-icons.tsx`); xóa prop `color` ở `DeviceIcon`; xóa prop `icon` ở `Banner` (luôn lấy icon theo `tone`); xóa `measurable`, `measuredBy`, `plannedDevices` và các test tương ứng trong `src/features/plan/math.ts` + `math.test.ts`.

#### `DEAD-02` — MINOR
- **Vị trí:** Hàng loạt export chỉ dùng nội bộ hoặc chỉ phục vụ unit test / chưa có caller production:
  - **Hàm/hằng nội bộ hoặc test-only:** `alerts/queries.ts:15` (`nextAlertOffset`), `alerts/schemas.ts:3` (`alertKinds`), `billing/forecast.ts:14,40` (`CHANGE_PARTS`, `cyclePassed`), `copilot/active-thread.ts:8` (`createCopilotThreadStore`), `copilot/audio.ts:117` (`playSource`), `copilot/hooks/use-conversation-actions.ts:14` (`UNDO_MS`), `copilot/live-speech.ts:3,5` (`maxSpeech`, `cutSpeech`), `notifications/inbox.ts:25` (`notificationRoute`), `plan/math.ts:98` (`meanKwh`), `privacy/export.ts:16` (`fetchMyData`), `profile/step-up-error.ts:23,29` (`accountErrorKey`, `codeAttemptsLeft`), `stats/days.ts:20` (`monthBefore`), `stats/queries.ts:6` (`statsKeys`), `stats/rooms.ts:30` (`roomSpending`), `hooks/use-session-gate.ts:7` (`SESSION_WAIT_MS`), `i18n/index.ts:41` (`resolveLanguage`), `lib/auth-client.ts:26,40` (`KEYCLOAK_CLIENT_ID`, `redirectUri`), `lib/online-manager.ts:5` (`networkListener`), `lib/pkce.ts:6` (`challengeFor`), `lib/pricing.ts:3` (`DEFAULT_VND_PER_KWH`), `lib/query-client.ts:5,8` (`shouldRetry`, `createQueryClient`), `lib/session.ts:84` (`handleSessionExpired`), `lib/storage.ts:4` (`storage`).
  - **Schema/type 0-ref trong production:** `devices/schemas.ts:3,12,32` (`deviceTypeSchema`, `DeviceType`, `deviceSchema` chỉ dùng bởi `fixtures.ts`), `household/schemas.ts:3,33,83,94,109` (`homeProfileSchema`, `homeSchema` chỉ dùng bởi `fixtures.ts`, `demoDeviceSchema`, `DemoHomeOption`, `Province`), `billing/schemas.ts:6,16,18,25,27,161,163,228,238`, `privacy/schemas.ts:7` (`aiDetailSchema`), `profile/schemas.ts:6,14,28,30,42,55`, `alerts/schemas.ts:59`, `alerts/templates.ts:6,10`, `auth/hooks/use-sign-in.ts:8`, `copilot/{chart,history,privacy,schemas}.ts`, `copilot/components/wappi-skia.tsx:15`, `devices/{power-runs,pricing}.ts`, `energy/usual.ts:4`, `stats/{api,cohort,days,rooms}.ts`, `lib/{auth-service,auth-token,http,nav-theme,push-device,share-geometry,sse,tab-bar-theme}.ts`, `stores/auth-store.ts:5`, và `*Props` ở 15 component (`avatar`, `banner`, `bar-chart`, `choice`, `confirm-dialog`, `form-field`, `line-chart`, `list-group`, `radio-row`, `sheet-header`, `snackbar`, `switch-row`, `range-bar`, `device-forecast-card`, `device-not-found`, `device-tip-card`, `use-pull-refresh`).
- **Quy tắc bị vi phạm:** Encapsulation / Minimal public API surface.
- **Vấn đề:** Bỏ `export` quá thoáng làm người đọc khó phân biệt đâu là public contract của module, đâu là helper nội bộ (`cyclePassed`, `CHANGE_PARTS`, `meanKwh`, `maxSpeech`, `KEYCLOAK_CLIENT_ID`, `tierUseSchema`, `aiDetailSchema`, `sessionSchema`...).
- **Cách sửa cụ thể:** Gỡ `export` với tất cả symbol nội bộ không có caller nào kể cả test (như `cyclePassed`, `CHANGE_PARTS`, `maxSpeech`, `KEYCLOAK_CLIENT_ID`, `tierUseSchema`, `deviceTypeSchema`, `aiDetailSchema`, `sessionSchema`, `stepUpPurposeSchema`); với symbol chỉ export để unit test (như `shouldRetry`, `networkListener`, `challengeFor`, `handleSessionExpired`, `storage`), giữ có chủ đích kèm `/** @internal */` hoặc kiểm thử qua public API. *(Lưu ý: `export type *Props` ở shared components có thể giữ có chủ đích nếu team xem là public API design system — nên chốt rõ 1 quy ước.)*

---

### 5.7. Hiệu năng React Native, State & i18n (`PERF-*`, `STATE-*`, `I18N-*`)

#### `PERF-01` — SHOULD
- **Vị trí:** `src/lib/format.ts:7,61`, `src/features/alerts/schemas.ts:132,134,140`, `src/features/alerts/sources.ts:42,55`, `src/features/copilot/chart.ts:59,65,81,87,94,105`, `src/features/copilot/components/widget-charts.tsx:75`, `src/features/devices/power-runs.ts:64`, `src/features/stats/days.ts:52`
- **Quy tắc bị vi phạm:** `vercel-react-native-skills` (`js-hoist-intl` — "Hoist `Intl` object creation").
- **Vấn đề:** `src/lib/format.ts` (được 52 file gọi, bao gồm các vòng lặp render chart và danh sách thiết bị/hóa đơn) khởi tạo `new Intl.NumberFormat` và `new Intl.DateTimeFormat` mới trên **mỗi lần gọi**. Ngoài ra 6 file feature khác tiếp tục tạo `new Intl.*` hoặc gọi `.toLocaleDateString`/`.toLocaleString` trực tiếp (riêng `widget-charts.tsx:75` tạo ngay trong render body của `QueryChart`). Trên Hermes/Android, tạo `Intl` lặp lại gây tốn CPU và áp lực GC đáng kể khi cuộn/render nhiều dòng.
- **Cách sửa cụ thể:** Thêm cache module-level (`Map<string, Intl.NumberFormat>` và `Map<string, Intl.DateTimeFormat>` theo key `${locale}:${JSON.stringify(options)}` có giới hạn entry) trong `src/lib/format.ts`, rồi thay toàn bộ các lời gọi `new Intl.*` / `.toLocale*String` ở 6 file feature bằng helper đã cache từ `@/lib/format`.

#### `PERF-02` — SHOULD
- **Vị trí:** `src/components/bar-chart.tsx:1,24`, `src/components/line-chart.tsx:1,119,227`, `src/components/stack-bar.tsx:1,72`, `src/features/copilot/components/widget-charts.tsx:1,22,74,99,105,107,132,152`, `src/features/copilot/components/widget-view.tsx:1,35`, `src/features/copilot/components/streaming-text.tsx:68`
- **Quy tắc bị vi phạm:** `docs/components.md` §7 & §8 (shared component độc lập thư viện list), `vercel-react-best-practices` (`rerender-*`), `vercel-react-native-skills` (`list-performance-*`).
- **Vấn đề:**
  1. 3 shared chart component (`BarChart`, `LineChart`, `StackBar`) phụ thuộc trực tiếp vào `useMappingHelper` của `@shopify/flash-list` dù đa số nơi sử dụng không nằm trong FlashList; hơn nữa ở `line-chart.tsx:227` và `widget-charts.tsx:99,105,107,132,152` lại truyền `getMappingKey(index, index)` (vẫn là key theo index, không có giá trị định danh ổn định).
  2. `StreamingText` (`streaming-text.tsx:68`) gọi `JSON.stringify(paragraph)` cho **mọi đoạn văn** ở **mỗi lần render** (kể cả trong lúc đang stream từng token) chỉ để comparator của `memo` so sánh chuỗi.
- **Cách sửa cụ thể:**
  1. Kiểm tra thực tế trên FlashList v2 khi render `WidgetView` trong `src/screens/wappi/chat-thread.tsx` (cần kiểm): nếu FlashList v2 chỉ yêu cầu `useMappingHelper` cho mảng con tái chế trong cell, bỏ `useMappingHelper` khỏi 3 shared chart hoặc dùng key thực tế (`band-${index}` / tên cột / row id) thay vì `getMappingKey(index, index)`.
  2. Ở `StreamingText`, giữ `segments` không tạo lại mảng cho các đoạn đã kết thúc (so sánh reference hoặc chỉ tính signature cho đoạn cuối đang stream).

#### `PERF-03` — MINOR
- **Vị trí:** `src/features/copilot/hooks/use-chat.ts:78-82,173,186`, `src/features/copilot/hooks/use-voice-task.ts:11,37`, `src/lib/session.ts:126-128`
- **Quy tắc bị vi phạm:** `docs/components.md` §7 ("React Compiler is on, so do not add `useMemo`/`useCallback` by habit"), `vercel-react-best-practices` (`client-event-listeners`).
- **Vấn đề:**
  1. `use-chat.ts` và `use-voice-task.ts` bọc thủ công `useMemo`/`useCallback` dù `experiments.reactCompiler: true` đang bật *(riêng `useFocusEffect(useCallback(...))` là ngoại lệ đúng theo yêu cầu API React Navigation)*.
  2. `src/lib/session.ts:126-128` gọi `AppState.addEventListener('change', ...)` trong `bootstrapAuth()` mà không có biến cờ bảo vệ đăng ký 1 lần (`retryListenerAttached`), có thể gắn nhiều listener trùng nếu `bootstrapAuth` chạy lại sau khi reset store về `'unknown'` (ví dụ trong test hoặc hot reload).
- **Cách sửa cụ thể:** Kiểm tra output của React Compiler (cần kiểm) để gỡ các `useMemo`/`useCallback` dư thừa trong `use-chat.ts` và `use-voice-task.ts` (giữ `useCallback` bên trong `useFocusEffect`); thêm cờ `let retryListenerAttached = false` bảo vệ `AppState.addEventListener` trong `src/lib/session.ts`.

#### `STATE-01` — SHOULD
- **Vị trí:** `src/stores/snackbar-store.ts:20`, `src/stores/preferences-store.ts:13,27-33`
- **Quy tắc bị vi phạm:** `docs/client-state.md` §1, §3 ("Curried `create<State>()(...)`"), §4 ("Persisted store: `name`, `version`, `partialize`, `migrate` for upgrades, validation in `merge`").
- **Vấn đề:**
  1. `snackbar-store.ts:20` dùng `create<SnackbarState>((set) => ...)` (không curried như 3 store còn lại) và không có mặt trong `docs/client-state.md`.
  2. `preferences-store.ts:31` dùng `migrate: (persisted) => persisted as PreferencesState` ép kiểu không kiểm tra, thiếu `partialize`, thiếu `merge` validate bằng Zod (nếu MMKV bị hỏng/sai kiểu `theme`, giá trị lạ truyền thẳng vào `Uniwind.setTheme`). Ngoài ra trường `watchPushPrompt` (lựa chọn prompt push của luồng alerts/notifications) đang trộn vào `preferences-store` chung của theme/ngôn ngữ.
- **Cách sửa cụ thể:** Đổi `snackbar-store.ts` sang `create<SnackbarState>()(...)` và cập nhật `docs/client-state.md`; bổ sung `partialize` + schema Zod trong `merge` cho `preferences-store.ts` (và cân nhắc tách `watchPushPrompt` hoặc ghi rõ phạm vi device-scoped trong tài liệu).

#### `I18N-01` — MINOR
- **Vị trí:** `src/i18n/locales/areas/noHome.en.json`, `src/i18n/locales/areas/noHome.vi.json`, `src/i18n/index.ts:19-20`, `src/i18n/areas.test.ts:28-46`, `src/features/copilot/privacy.ts:28-43`
- **Quy tắc bị vi phạm:** `AGENTS.md:53,85` ("File names are kebab-case", "User-visible strings use i18n keys (en and vi, same keys)"), `docs/architecture.md:43`.
- **Vấn đề:**
  1. Toàn bộ repo dùng kebab-case, duy nhất cặp `noHome.en.json` / `noHome.vi.json` dùng camelCase (vì `areas.test.ts` suy thẳng tên namespace từ tên file).
  2. `src/features/copilot/privacy.ts:28-43` hardcode object chuỗi song ngữ `en`/`vi` (`'card number'`, `'số thẻ'`, ...) trực tiếp trong file TypeScript thay vì lấy từ `src/i18n/` *(cần kiểm với backend xem chuỗi trong `[...]` có bắt buộc khớp exact token phía server hay là text hiển thị thuần túy)*.
- **Cách sửa cụ thể:** Đổi tên thành `no-home.en.json` và `no-home.vi.json`, cập nhật import trong `src/i18n/index.ts` và thêm chuyển đổi kebab -> camelCase (hoặc dùng khóa `no-home`) trong `src/i18n/areas.test.ts`. Với `copilot/privacy.ts`, nếu là chuỗi hiển thị user thì chuyển sang `wappi.en.json`/`wappi.vi.json`, còn nếu là giao thức khớp backend thì thêm comment rõ ràng.

---

## 6. Điểm làm tốt (giữ nguyên khi refactor)

- **`src/skin/` (13 file + `skin.test.ts`):** Tách bạch rất sạch khỏi vendored `src/components/ui/`, dùng semantic tokens và `tva`, bảo vệ bằng `design-guard.test.ts` và `uniwind-guard.test.ts`.
- **React 19 & RN primitives trong phạm vi:** 0 lỗi `forwardRef`, 0 lỗi `useContext`, 0 `TouchableOpacity`, 0 `Image` từ `react-native`, 0 selector đọc toàn bộ Zustand store (`useXStore()`).
- **Lớp HTTP & Auth core (`src/lib/http.ts`, `src/lib/errors.ts`, `src/lib/auth-service.ts`, `src/lib/auth-token.ts`):** Xử lý single-flight 401 refresh, timeout, AbortController, Zod parse và test coverage rất chặt.
- **`src/features/weather/`:** Hình mẫu gọn gàng đúng chuẩn feature slice (`api.ts`, `schemas.ts`, `queries.ts`, `mood.ts` + colocated tests).
- **`src/components/states/offline-state.tsx` & `empty-state.tsx`:** Thực thi chuẩn mẫu explicit variant và children action slot.

---

## 7. BẢNG PHỤ — Kiểm kê đầy đủ toàn bộ 355 file trong phạm vi

| File | Số dòng | Kết quả (OK / ID vấn đề) |
| --- | ---: | --- |
| `src/components/action-icons.tsx` | 53 | PLACE-03, DEAD-01 |
| `src/components/avatar.test.tsx` | 30 | OK |
| `src/components/avatar.tsx` | 73 | DUP-02, DEAD-02 |
| `src/components/banner.test.tsx` | 55 | OK |
| `src/components/banner.tsx` | 89 | DEAD-01, COMP-06, DEAD-02 |
| `src/components/bar-chart.test.tsx` | 103 | OK |
| `src/components/bar-chart.tsx` | 104 | PERF-02, DEAD-02 |
| `src/components/choice.test.tsx` | 60 | OK |
| `src/components/choice.tsx` | 88 | COMP-04, DEAD-02 |
| `src/components/confirm-dialog.test.tsx` | 90 | OK |
| `src/components/confirm-dialog.tsx` | 71 | COMP-06, DEAD-02 |
| `src/components/detail-header.test.tsx` | 47 | OK |
| `src/components/detail-header.tsx` | 43 | OK |
| `src/components/device-icon.test.tsx` | 66 | OK |
| `src/components/device-icon.tsx` | 105 | COMP-03, DUP-02, DEAD-01 |
| `src/components/eyebrow-card.test.tsx` | 18 | OK |
| `src/components/eyebrow-card.tsx` | 36 | ARCH-04 |
| `src/components/floating-tab-bar.test.tsx` | 98 | OK |
| `src/components/floating-tab-bar.tsx` | 118 | PLACE-03, DUP-02 |
| `src/components/form-field.test.tsx` | 49 | OK |
| `src/components/form-field.tsx` | 51 | DEAD-02 |
| `src/components/headline.test.tsx` | 14 | OK |
| `src/components/headline.tsx` | 22 | COMP-03 |
| `src/components/line-chart.test.tsx` | 164 | OK |
| `src/components/line-chart.tsx` | 333 | DUP-03, PERF-02, DEAD-02 |
| `src/components/list-group.test.tsx` | 136 | OK |
| `src/components/list-group.tsx` | 224 | COMP-01, COMP-06, DEAD-02 |
| `src/components/radio-row.test.tsx` | 58 | OK |
| `src/components/radio-row.tsx` | 54 | DEAD-02 |
| `src/components/round-icon-button.test.tsx` | 27 | OK |
| `src/components/round-icon-button.tsx` | 22 | COMP-03 |
| `src/components/screen-header.test.tsx` | 40 | OK |
| `src/components/screen-header.tsx` | 33 | PLACE-03 |
| `src/components/section-label.tsx` | 14 | OK |
| `src/components/segmented-control.test.tsx` | 21 | OK |
| `src/components/segmented-control.tsx` | 44 | OK |
| `src/components/sheet-header.test.tsx` | 49 | OK |
| `src/components/sheet-header.tsx` | 59 | COMP-02, DEAD-02 |
| `src/components/snackbar.test.tsx` | 56 | OK |
| `src/components/snackbar.tsx` | 48 | COMP-03, PLACE-03, DEAD-02 |
| `src/components/spacing.ts` | 4 | PLACE-05 |
| `src/components/stack-bar.test.tsx` | 20 | OK |
| `src/components/stack-bar.tsx` | 105 | PERF-02 |
| `src/components/states/empty-state.tsx` | 41 | COMP-06 |
| `src/components/states/error-state.tsx` | 43 | COMP-06 |
| `src/components/states/offline-state.tsx` | 18 | OK |
| `src/components/states/preview-state.tsx` | 56 | COMP-06 |
| `src/components/states/skeleton.tsx` | 47 | OK |
| `src/components/states/state-style.ts` | 8 | OK |
| `src/components/states/states.test.tsx` | 151 | OK |
| `src/components/switch-row.test.tsx` | 50 | OK |
| `src/components/switch-row.tsx` | 54 | DEAD-02 |
| `src/features/alerts/api.test.ts` | 113 | OK |
| `src/features/alerts/api.ts` | 120 | OK |
| `src/features/alerts/components/alert-feedback.tsx` | 53 | ARCH-07, PLACE-04 |
| `src/features/alerts/components/alert-sheet.test.tsx` | 51 | OK |
| `src/features/alerts/components/alert-sheet.tsx` | 146 | ARCH-07, FEAT-04, DUP-04 |
| `src/features/alerts/components/device-anomaly-alerts.tsx` | 73 | PLACE-04 |
| `src/features/alerts/components/number-stepper.tsx` | 46 | PLACE-02 |
| `src/features/alerts/device-event.test.ts` | 55 | PLACE-01 |
| `src/features/alerts/hooks/use-alert-mutations.ts` | 56 | FEAT-04 |
| `src/features/alerts/presentation.test.ts` | 162 | OK |
| `src/features/alerts/presentation.ts` | 176 | DUP-04 |
| `src/features/alerts/queries.ts` | 52 | FEAT-02, DEAD-02 |
| `src/features/alerts/recent.test.ts` | 42 | PLACE-01 |
| `src/features/alerts/schemas.ts` | 145 | FEAT-03, PERF-01, DEAD-02 |
| `src/features/alerts/sources.test.ts` | 96 | OK |
| `src/features/alerts/sources.ts` | 120 | DUP-04, PERF-01 |
| `src/features/alerts/templates.test.ts` | 161 | OK |
| `src/features/alerts/templates.ts` | 145 | DEAD-02 |
| `src/features/alerts/watch-input.test.ts` | 18 | PLACE-01 |
| `src/features/auth/auth-error.test.ts` | 50 | OK |
| `src/features/auth/auth-error.ts` | 20 | OK |
| `src/features/auth/guest.test.ts` | 11 | OK |
| `src/features/auth/guest.ts` | 5 | OK |
| `src/features/auth/hooks/auth-mutations.test.tsx` | 93 | OK |
| `src/features/auth/hooks/use-account-action.test.tsx` | 48 | OK |
| `src/features/auth/hooks/use-account-action.ts` | 24 | ARCH-02, FEAT-04 |
| `src/features/auth/hooks/use-forgot-password.test.tsx` | 49 | OK |
| `src/features/auth/hooks/use-forgot-password.ts` | 18 | ARCH-03, FEAT-04 |
| `src/features/auth/hooks/use-reauthenticate.test.tsx` | 52 | OK |
| `src/features/auth/hooks/use-reauthenticate.ts` | 18 | FEAT-04 |
| `src/features/auth/hooks/use-sign-in-guest.test.tsx` | 57 | OK |
| `src/features/auth/hooks/use-sign-in-guest.ts` | 18 | FEAT-04 |
| `src/features/auth/hooks/use-sign-in.ts` | 26 | FEAT-04, DEAD-02 |
| `src/features/auth/hooks/use-sign-out.ts` | 7 | FEAT-04 |
| `src/features/billing/api.test.ts` | 314 | OK |
| `src/features/billing/api.ts` | 95 | OK |
| `src/features/billing/components/range-bar.test.tsx` | 64 | OK |
| `src/features/billing/components/range-bar.tsx` | 55 | PLACE-04, DEAD-02 |
| `src/features/billing/components/tier-ladder.test.tsx` | 56 | OK |
| `src/features/billing/components/tier-ladder.tsx` | 162 | PLACE-04, COMP-06, DUP-03 |
| `src/features/billing/forecast.test.ts` | 349 | OK |
| `src/features/billing/forecast.ts` | 276 | ARCH-05, DUP-01, DUP-04, DEAD-02 |
| `src/features/billing/hooks/use-billing-day.test.tsx` | 57 | OK |
| `src/features/billing/hooks/use-billing-day.ts` | 50 | PLACE-02, DUP-04 |
| `src/features/billing/queries.ts` | 36 | FEAT-01, FEAT-02 |
| `src/features/billing/schemas.ts` | 415 | DUP-01, DEAD-02 |
| `src/features/copilot/active-thread.test.ts` | 27 | OK |
| `src/features/copilot/active-thread.ts` | 76 | ARCH-01, PLACE-01, DEAD-02 |
| `src/features/copilot/api.test.ts` | 25 | OK |
| `src/features/copilot/api.ts` | 128 | ARCH-06 |
| `src/features/copilot/audio.test.ts` | 41 | OK |
| `src/features/copilot/audio.ts` | 164 | PLACE-01, DEAD-02 |
| `src/features/copilot/chart.test.ts` | 65 | OK |
| `src/features/copilot/chart.ts` | 111 | PLACE-01, PERF-01, DEAD-02 |
| `src/features/copilot/components/recording-bar.tsx` | 44 | PLACE-04 |
| `src/features/copilot/components/streaming-text.tsx` | 74 | PLACE-04, PERF-02 |
| `src/features/copilot/components/voice-icon.tsx` | 33 | PLACE-04, DUP-02 |
| `src/features/copilot/components/voice-mode.tsx` | 88 | PLACE-04 |
| `src/features/copilot/components/wappi-avatar.test.tsx` | 65 | OK |
| `src/features/copilot/components/wappi-avatar.tsx` | 193 | PLACE-02 |
| `src/features/copilot/components/wappi-skia.tsx` | 112 | PLACE-02, PLACE-04, DEAD-02 |
| `src/features/copilot/components/widget-charts.tsx` | 169 | PLACE-04, DUP-03, PERF-01, PERF-02 |
| `src/features/copilot/components/widget-view.test.tsx` | 347 | OK |
| `src/features/copilot/components/widget-view.tsx` | 307 | ARCH-04, PLACE-04, COMP-05, PERF-02 |
| `src/features/copilot/history.test.ts` | 33 | OK |
| `src/features/copilot/history.ts` | 36 | PLACE-01, DUP-04, DEAD-02 |
| `src/features/copilot/hooks/use-chat.test.tsx` | 48 | OK |
| `src/features/copilot/hooks/use-chat.ts` | 217 | PERF-03 |
| `src/features/copilot/hooks/use-conversation-actions.test.tsx` | 37 | OK |
| `src/features/copilot/hooks/use-conversation-actions.ts` | 90 | DEAD-02 |
| `src/features/copilot/hooks/use-voice-task.test.ts` | 111 | OK |
| `src/features/copilot/hooks/use-voice-task.ts` | 65 | PERF-03 |
| `src/features/copilot/live-answer.test.ts` | 35 | OK |
| `src/features/copilot/live-answer.ts` | 36 | PLACE-01 |
| `src/features/copilot/live-speech.test.ts` | 117 | OK |
| `src/features/copilot/live-speech.ts` | 98 | PLACE-01, DEAD-02 |
| `src/features/copilot/moods.test.ts` | 21 | OK |
| `src/features/copilot/moods.ts` | 58 | PLACE-01, PLACE-02 |
| `src/features/copilot/privacy.test.ts` | 31 | OK |
| `src/features/copilot/privacy.ts` | 73 | PLACE-01, I18N-01, DEAD-02 |
| `src/features/copilot/queries.ts` | 21 | OK |
| `src/features/copilot/replies.ts` | 1 | PLACE-01 |
| `src/features/copilot/schemas.ts` | 241 | DEAD-02 |
| `src/features/copilot/stream.test.ts` | 137 | OK |
| `src/features/copilot/stream.ts` | 63 | PLACE-01 |
| `src/features/copilot/text.test.ts` | 20 | OK |
| `src/features/copilot/text.ts` | 45 | PLACE-01 |
| `src/features/copilot/voice-errors.ts` | 32 | PLACE-01 |
| `src/features/copilot/wappi.avatar.json` | 53 | PLACE-01, PLACE-02 |
| `src/features/copilot/widget-links.ts` | 28 | ARCH-04, PLACE-01 |
| `src/features/devices/api.test.ts` | 117 | OK |
| `src/features/devices/api.ts` | 28 | OK |
| `src/features/devices/components/device-forecast-card.tsx` | 273 | PLACE-04, DEAD-02 |
| `src/features/devices/components/device-not-found.tsx` | 30 | DEAD-02 |
| `src/features/devices/components/device-tip-card.tsx` | 98 | PLACE-04, FEAT-04, DEAD-02 |
| `src/features/devices/fixtures.ts` | 101 | OK |
| `src/features/devices/forecast-math.test.ts` | 122 | OK |
| `src/features/devices/forecast-math.ts` | 88 | ARCH-05, DUP-01 |
| `src/features/devices/power-runs.test.ts` | 81 | OK |
| `src/features/devices/power-runs.ts` | 70 | ARCH-05, DUP-04, PERF-01, DEAD-02 |
| `src/features/devices/pricing.test.ts` | 130 | OK |
| `src/features/devices/pricing.ts` | 86 | PLACE-01, DUP-04, DEAD-02 |
| `src/features/devices/queries.ts` | 20 | FEAT-01 |
| `src/features/devices/schemas.ts` | 196 | DUP-01, DEAD-02 |
| `src/features/energy/activity.test.ts` | 25 | OK |
| `src/features/energy/activity.ts` | 24 | OK |
| `src/features/energy/api.test.ts` | 68 | OK |
| `src/features/energy/api.ts` | 48 | DUP-04 |
| `src/features/energy/queries.ts` | 23 | FEAT-01, FEAT-02 |
| `src/features/energy/schemas.ts` | 33 | OK |
| `src/features/energy/usual.test.ts` | 27 | OK |
| `src/features/energy/usual.ts` | 20 | DEAD-02 |
| `src/features/household/api.test.ts` | 104 | OK |
| `src/features/household/api.ts` | 106 | FEAT-04 |
| `src/features/household/fixtures.ts` | 14 | OK |
| `src/features/household/home-loading.ts` | 5 | PLACE-01 |
| `src/features/household/hooks/household-mutations.test.tsx` | 126 | OK |
| `src/features/household/hooks/use-accept-invite.ts` | 33 | OK |
| `src/features/household/hooks/use-home-error.ts` | 31 | OK |
| `src/features/household/hooks/use-household-actions.test.tsx` | 162 | OK |
| `src/features/household/hooks/use-household-actions.ts` | 55 | OK |
| `src/features/household/hooks/use-set-active-home.ts` | 14 | OK |
| `src/features/household/hooks/use-view-demo-home.ts` | 19 | OK |
| `src/features/household/members.test.ts` | 21 | OK |
| `src/features/household/members.ts` | 10 | PLACE-01 |
| `src/features/household/queries.test.ts` | 24 | OK |
| `src/features/household/queries.ts` | 57 | OK |
| `src/features/household/schemas.ts` | 109 | DEAD-02 |
| `src/features/notifications/api.test.ts` | 64 | OK |
| `src/features/notifications/api.ts` | 39 | ARCH-06 |
| `src/features/notifications/hooks/use-inbox-mutations.test.tsx` | 100 | OK |
| `src/features/notifications/hooks/use-inbox-mutations.ts` | 61 | OK |
| `src/features/notifications/hooks/use-push-permission.test.tsx` | 100 | OK |
| `src/features/notifications/hooks/use-push-permission.ts` | 51 | ARCH-07, FEAT-01, FEAT-04 |
| `src/features/notifications/hooks/use-update-notification-preference.test.tsx` | 148 | OK |
| `src/features/notifications/hooks/use-update-notification-preference.ts` | 37 | OK |
| `src/features/notifications/inbox.test.ts` | 86 | OK |
| `src/features/notifications/inbox.ts` | 69 | ARCH-04, DEAD-02 |
| `src/features/notifications/push-inbox.test.ts` | 175 | OK |
| `src/features/notifications/push-inbox.ts` | 105 | OK |
| `src/features/notifications/queries.ts` | 21 | OK |
| `src/features/notifications/schemas.ts` | 29 | FEAT-03 |
| `src/features/plan/api.test.ts` | 92 | OK |
| `src/features/plan/api.ts` | 81 | OK |
| `src/features/plan/components/plan-action-pick.tsx` | 56 | PLACE-04 |
| `src/features/plan/hooks/use-plan-mutations.ts` | 35 | FEAT-04 |
| `src/features/plan/math.test.ts` | 343 | OK |
| `src/features/plan/math.ts` | 209 | FEAT-03, DUP-04, DEAD-01, DEAD-02 |
| `src/features/plan/presentation.test.ts` | 48 | OK |
| `src/features/plan/presentation.ts` | 46 | DUP-04 |
| `src/features/plan/queries.ts` | 35 | OK |
| `src/features/plan/schemas.ts` | 91 | OK |
| `src/features/privacy/api.ts` | 61 | FEAT-04, DUP-04 |
| `src/features/privacy/export.test.ts` | 136 | OK |
| `src/features/privacy/export.ts` | 49 | ARCH-03, DEAD-02 |
| `src/features/privacy/hooks/use-privacy-actions.ts` | 53 | ARCH-02 |
| `src/features/privacy/privacy-error.test.ts` | 23 | OK |
| `src/features/privacy/privacy-error.ts` | 18 | OK |
| `src/features/privacy/queries.ts` | 37 | FEAT-01, FEAT-04 |
| `src/features/privacy/schemas.ts` | 103 | FEAT-03, DUP-04, DEAD-02 |
| `src/features/profile/api.test.ts` | 149 | OK |
| `src/features/profile/api.ts` | 108 | OK |
| `src/features/profile/delete-account-error.test.ts` | 26 | OK |
| `src/features/profile/delete-account-error.ts` | 17 | PLACE-01 |
| `src/features/profile/hooks/use-account-mutations.test.tsx` | 167 | OK |
| `src/features/profile/hooks/use-account-mutations.ts` | 119 | OK |
| `src/features/profile/hooks/use-account.ts` | 7 | FEAT-04 |
| `src/features/profile/hooks/use-delete-account.test.tsx` | 53 | OK |
| `src/features/profile/hooks/use-delete-account.ts` | 15 | FEAT-04 |
| `src/features/profile/hooks/use-me.ts` | 5 | FEAT-04 |
| `src/features/profile/hooks/use-my-picture.ts` | 19 | FEAT-01 |
| `src/features/profile/queries.ts` | 28 | OK |
| `src/features/profile/schemas.ts` | 62 | FEAT-03, DEAD-02 |
| `src/features/profile/step-up-error.test.ts` | 78 | OK |
| `src/features/profile/step-up-error.ts` | 47 | PLACE-01, DEAD-02 |
| `src/features/stats/api.test.ts` | 238 | OK |
| `src/features/stats/api.ts` | 167 | DUP-04, DEAD-02 |
| `src/features/stats/cohort.test.ts` | 47 | OK |
| `src/features/stats/cohort.ts` | 53 | DEAD-02 |
| `src/features/stats/days.test.ts` | 160 | OK |
| `src/features/stats/days.ts` | 193 | DUP-01, DUP-04, PERF-01, DEAD-02 |
| `src/features/stats/expected.test.ts` | 50 | OK |
| `src/features/stats/expected.ts` | 70 | OK |
| `src/features/stats/queries.ts` | 52 | FEAT-01, DEAD-02 |
| `src/features/stats/rooms.test.ts` | 77 | OK |
| `src/features/stats/rooms.ts` | 99 | DEAD-02 |
| `src/features/stats/schemas.ts` | 84 | DUP-04 |
| `src/features/weather/api.test.ts` | 39 | OK |
| `src/features/weather/api.ts` | 21 | OK |
| `src/features/weather/mood.test.ts` | 16 | OK |
| `src/features/weather/mood.ts` | 12 | OK |
| `src/features/weather/queries.ts` | 12 | OK |
| `src/features/weather/schemas.ts` | 32 | OK |
| `src/hooks/use-app-state-focus.test.ts` | 23 | OK |
| `src/hooks/use-app-state-focus.ts` | 12 | OK |
| `src/hooks/use-keyboard-visible.ts` | 16 | OK |
| `src/hooks/use-nav-theme.ts` | 33 | DUP-03 |
| `src/hooks/use-pull-refresh.test.ts` | 175 | OK |
| `src/hooks/use-pull-refresh.ts` | 93 | DEAD-02 |
| `src/hooks/use-screen-focused.ts` | 14 | PLACE-03 |
| `src/hooks/use-session-gate.test.ts` | 99 | OK |
| `src/hooks/use-session-gate.ts` | 43 | DEAD-02 |
| `src/hooks/use-tab-bar-inset.test.ts` | 28 | OK |
| `src/hooks/use-tab-bar-inset.ts` | 19 | OK |
| `src/hooks/use-tab-bar-theme.ts` | 22 | DUP-03 |
| `src/i18n/areas.test.ts` | 47 | I18N-01 |
| `src/i18n/index.test.ts` | 27 | OK |
| `src/i18n/index.ts` | 106 | I18N-01, DEAD-02 |
| `src/i18n/locales.test.ts` | 11 | OK |
| `src/i18n/locales/areas/account.en.json` | 142 | OK |
| `src/i18n/locales/areas/account.vi.json` | 142 | OK |
| `src/i18n/locales/areas/alerts.en.json` | 245 | OK |
| `src/i18n/locales/areas/alerts.vi.json` | 245 | OK |
| `src/i18n/locales/areas/auth.en.json` | 43 | OK |
| `src/i18n/locales/areas/auth.vi.json` | 43 | OK |
| `src/i18n/locales/areas/devices.en.json` | 142 | OK |
| `src/i18n/locales/areas/devices.vi.json` | 142 | OK |
| `src/i18n/locales/areas/home.en.json` | 81 | OK |
| `src/i18n/locales/areas/home.vi.json` | 81 | OK |
| `src/i18n/locales/areas/money.en.json` | 130 | OK |
| `src/i18n/locales/areas/money.vi.json` | 130 | OK |
| `src/i18n/locales/areas/noHome.en.json` | 22 | I18N-01 |
| `src/i18n/locales/areas/noHome.vi.json` | 22 | I18N-01 |
| `src/i18n/locales/areas/notifications.en.json` | 63 | OK |
| `src/i18n/locales/areas/notifications.vi.json` | 63 | OK |
| `src/i18n/locales/areas/now.en.json` | 42 | OK |
| `src/i18n/locales/areas/now.vi.json` | 42 | OK |
| `src/i18n/locales/areas/plan.en.json` | 85 | OK |
| `src/i18n/locales/areas/plan.vi.json` | 85 | OK |
| `src/i18n/locales/areas/privacy.en.json` | 75 | OK |
| `src/i18n/locales/areas/privacy.vi.json` | 75 | OK |
| `src/i18n/locales/areas/settings.en.json` | 33 | OK |
| `src/i18n/locales/areas/settings.vi.json` | 33 | OK |
| `src/i18n/locales/areas/stats.en.json` | 118 | OK |
| `src/i18n/locales/areas/stats.vi.json` | 118 | OK |
| `src/i18n/locales/areas/wappi.en.json` | 260 | OK |
| `src/i18n/locales/areas/wappi.vi.json` | 260 | OK |
| `src/i18n/locales/en.json` | 37 | OK |
| `src/i18n/locales/vi.json` | 37 | OK |
| `src/lib/auth-client.test.ts` | 189 | OK |
| `src/lib/auth-client.ts` | 132 | PLACE-05, DEAD-02 |
| `src/lib/auth-redirect.test.ts` | 27 | OK |
| `src/lib/auth-redirect.ts` | 9 | PLACE-05 |
| `src/lib/auth-service.test.ts` | 565 | OK |
| `src/lib/auth-service.ts` | 395 | PLACE-05, DUP-03, DEAD-02 |
| `src/lib/auth-token.test.ts` | 144 | OK |
| `src/lib/auth-token.ts` | 77 | PLACE-05, DUP-03, DEAD-02 |
| `src/lib/errors.test.ts` | 62 | OK |
| `src/lib/errors.ts` | 78 | OK |
| `src/lib/format.test.ts` | 55 | OK |
| `src/lib/format.ts` | 62 | DUP-04, PERF-01 |
| `src/lib/http.test.ts` | 835 | OK |
| `src/lib/http.ts` | 273 | DEAD-02 |
| `src/lib/initials.test.ts` | 18 | OK |
| `src/lib/initials.ts` | 11 | OK |
| `src/lib/legacy-auth-storage.test.ts` | 62 | OK |
| `src/lib/legacy-auth-storage.ts` | 40 | PLACE-05 |
| `src/lib/nav-theme.test.ts` | 68 | OK |
| `src/lib/nav-theme.ts` | 51 | PLACE-05, DEAD-02 |
| `src/lib/online-manager.test.ts` | 84 | OK |
| `src/lib/online-manager.ts` | 29 | DEAD-02 |
| `src/lib/pkce.test.ts` | 28 | OK |
| `src/lib/pkce.ts` | 22 | PLACE-05, DEAD-02 |
| `src/lib/pricing.test.ts` | 21 | OK |
| `src/lib/pricing.ts` | 37 | PLACE-05, DEAD-02 |
| `src/lib/push-device.test.ts` | 405 | OK |
| `src/lib/push-device.ts` | 212 | DEAD-02 |
| `src/lib/query-client.test.ts` | 26 | OK |
| `src/lib/query-client.ts` | 17 | DEAD-02 |
| `src/lib/session.test.ts` | 688 | OK |
| `src/lib/session.ts` | 177 | ARCH-01, ARCH-03, PLACE-05, PERF-03, DEAD-02 |
| `src/lib/share-geometry.test.ts` | 40 | OK |
| `src/lib/share-geometry.ts` | 27 | PLACE-03, DEAD-02 |
| `src/lib/sse.test.ts` | 117 | OK |
| `src/lib/sse.ts` | 48 | DEAD-02 |
| `src/lib/storage.test.ts` | 10 | OK |
| `src/lib/storage.ts` | 12 | DEAD-02 |
| `src/lib/tab-bar-theme.test.ts` | 26 | OK |
| `src/lib/tab-bar-theme.ts` | 41 | DEAD-02 |
| `src/lib/token-picture.test.ts` | 17 | OK |
| `src/lib/token-picture.ts` | 10 | PLACE-03, DUP-03 |
| `src/skin/actionsheet.ts` | 85 | OK |
| `src/skin/badge.ts` | 43 | OK |
| `src/skin/button.ts` | 122 | COMP-06 |
| `src/skin/card.ts` | 14 | OK |
| `src/skin/divider.ts` | 11 | OK |
| `src/skin/heading.ts` | 36 | OK |
| `src/skin/icon.ts` | 15 | OK |
| `src/skin/input.ts` | 17 | OK |
| `src/skin/modal.ts` | 47 | OK |
| `src/skin/pressable.ts` | 5 | OK |
| `src/skin/progress.ts` | 28 | OK |
| `src/skin/skin.test.ts` | 220 | OK |
| `src/skin/switch.ts` | 16 | OK |
| `src/skin/text.ts` | 40 | OK |
| `src/stores/auth-store.test.ts` | 24 | OK |
| `src/stores/auth-store.ts` | 21 | DEAD-02 |
| `src/stores/preferences-store.test.ts` | 55 | OK |
| `src/stores/preferences-store.ts` | 35 | STATE-01 |
| `src/stores/push-prompt-store.test.ts` | 21 | OK |
| `src/stores/push-prompt-store.ts` | 15 | OK |
| `src/stores/snackbar-store.test.ts` | 43 | OK |
| `src/stores/snackbar-store.ts` | 38 | STATE-01 |
