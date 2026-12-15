# Spec: Chuẩn kiến trúc đích & xử lý triệt để nợ kỹ thuật `wattprint-expo`

Record: none. Intent: `intent.md`. Audit: `audit.md` (IDs: `STR-*`, `COMP-*`, `DATA-*`, `PERF-*`, `HYG-*`, `DOC-*`).
Duyệt: theo uỷ quyền của chủ project trong `intent.md`.

## 1. Kiến trúc thư mục đích (xoá `src/skin/` và `src/shell/`)

```text
src/
  app/                        Expo Router routes ONLY: thin route hoặc _layout.tsx
    (auth)/
    (app)/
      (tabs)/
      add-watch.tsx           modal route mới thay AddWatchSheet (presentation: 'modal')
      ...
  screens/
    layout/                   app-wired layout chrome (tương đương app/.../_components bên Next.js):
                              home-gate.tsx, push-notifications.tsx, app-header.tsx,
                              floating-tab-bar.tsx, snackbar-host.tsx
    <area>/                   chỉ *-screen.tsx, hooks & pure helpers của khu
      components/             mảnh UI riêng khu này
  features/<name>/            api.ts, schemas.ts, queries.ts, pure logic, hooks/, components/
  components/
    layout/                   pure layout chrome (KHÔNG import features/stores/router):
                              app-header-view.tsx, detail-header.tsx, detail-screen.tsx,
                              header-button.tsx, safe-area.tsx, spacing.ts
    charts/                   bar-chart.tsx, line-chart.tsx, stack-bar.tsx
    shared/                   presentational UI dùng chung (KHÔNG import features/router/stores)
    states/                   empty-state, error-state, offline-state, preview-state,
                              query-state, stale-query-banner, skeleton
    ui/                       vendored Gluestack primitives
      skin/                   13 file tva (từ src/skin/ chuyển vào) + __tests__/skin.test.ts
  lib/                        hạ tầng & tiện ích thuần (auth/, http, errors, format, storage, ...)
    domain/                   logic thuần bắt buộc chia sẻ giữa >=2 features (device-forecast, pricing, profile-keys)
  hooks/  stores/  i18n/      app-wide hooks, Zustand stores (100% create()), i18n + use-locale.ts
  test/                       render.tsx, wappi-mocks.ts, wappi-screen.tsx, fixtures/*.ts(x)
tests/
  guards/                     repo-wide guards (thêm R14: cấm test imports trong shipping src/)
  routes/
plugins/                      mỗi plugin có 1 file .test.ts đi kèm
```

### Chiều phụ thuộc (5 tầng sạch như `wattprint-nextjs`)
`app -> screens -> features -> components -> lib, stores, hooks, i18n, env`
- `components/ui/skin/` là leaf thuần style tokens: chỉ `components/ui/*` được import; `eslint.config.js` vẫn lint `src/components/ui/skin/**` (dùng `!src/components/ui/skin/**` trong ignores của `components/ui/**`); `design-guard.test.ts` vẫn cấm `dark:` colour pairs trong `src/components/ui/skin/`.
- `screens/layout/` là khu vực duy nhất các `screens/<area>` (chỉ `app-header`) và `app/**/_layout.tsx` được phép import; `screens/layout/` không được import `screens/<area>` hay `app/`.
- `components/` (ngoài `ui/`) không được import `features/`, `screens/`, `app/`, `expo-router`, `@/stores/`, `@/lib/auth`, `@/lib/http`, `@tanstack/react-query`.
- **Guard mới `R14`** (`tests/guards/structure.test.ts`): mọi file shipping trong `src/` không được import `@testing-library/*` hoặc `@/test/*`.
- **Bỏ `R8` (`shellShared`)**, thay bằng quy tắc `screens/layout/` trong `eslint.boundaries.js` + `structure.test.ts` (mọi file root trong `screens/layout/` phải được import bởi `app/` hoặc ≥2 screen areas).

### Các lựa chọn đã cân nhắc (Approaches)
1. **Cách A (Đã chọn):** Gộp `skin/` vào `components/ui/skin/`, giải thể `shell/`, tách `AddWatchSheet` thành modal route `/(app)/add-watch`, gom app-wired chrome vào `screens/layout/` và pure chrome vào `components/layout/`. *Ưu điểm:* 0 tầng top-level lạ, 5 tầng sạch khớp `wattprint-nextjs`, tách rạch ròi pure UI vs data-wired layout, bỏ hoàn toàn ngoại lệ cross-feature cho `AddWatchSheet`.
2. **Cách B (Bác bỏ):** Giữ `AddWatchSheet` dạng inline sheet trong `screens/layout/`. *Lý do bỏ:* vẫn trộn domain workflow 5 feature vào layout chrome.
3. **Cách C (Bác bỏ):** Cho phép `components/layout/` import `features/` và `stores/`. *Lý do bỏ:* phá ranh giới tầng `components` thuần presentational như `wattprint-nextjs`.

## 2. Thiết kế Vercel Composition Patterns (`COMP-01..07`)

1. **`WappiProvider` (`screens/wappi/components/wappi-provider.tsx`)** — giải quyết `COMP-01`, `PERF-02`:
   - Áp dụng `state-context-interface` (`{ state, actions, meta }`) và tách 2 context như `wattprint-nextjs/copilot-provider.tsx`:
     - `WappiActionsContext` (stable callbacks + `meta`: `home`, `lang`, `focused`, `tabBarSpace`) — **không re-render khi streaming**.
     - `WappiStateContext` (reactive UI state: `messages`, `isReplying`, `live`, `consent`, `draft`, `voice`, `sheet`, `endedWatches`, `ratingPending`, errors).
   - `WorkspaceHeader`, `WorkspaceBody`, `ChatList`, `WorkspaceComposer`, `WorkspaceSheets` đọc qua `useWappiState()` / `useWappiActions()` thay vì nhận 50+ props.
   - `ChatList` chỉ nhận `messages` + `scroll` (hoặc lấy từ context), bỏ `extraData={renderItem}` 17 deps; `AnswerCard` chỉ nhận `message`, `isLast`, `isLive` + đọc action ổn định từ `useWappiActions()`.
   - Tách `<ElapsedTimer startedAt={...} />` trong `AnswerCard` để tin nhắn lịch sử không tạo `useState(Date.now)`; hoist `FadeIn` entering factories theo index cố định hoặc helper ngoài `.map()`.
2. **Compound `BottomSheet` (`components/shared/bottom-sheet.tsx`)** — giải quyết `COMP-02`:
   - `BottomSheetContext` (`{ onClose }`), đọc bằng React 19 `use()`.
   - Exports: `BottomSheet` (5 props: `open`, `onClose`, `handle?`, `accessibilityLabel?`, `contentClassName?`, `children`), `BottomSheetHeader` (`title`, `closeLabel`, `onClose?`, `trailing?`), `BottomSheetConfirmAction` (`onPress`, `label`, `busy?`), `BottomSheetBody` (`className?`, `children`), `BottomSheetScrollBody` (`className?`, `contentClassName?`, `children` — thống nhất dùng `ActionsheetScrollView`, xoá lẫn lộn `ScrollView` vs `ActionsheetScrollView`).
   - Xoá 7 prop pass-through trên `BottomSheet`; xoá `components/shared/sheet-header.tsx` sau khi migrate 28 caller.
3. **Explicit `ActionRow` / `InfoRow` + shared row shell (`components/shared/list-group.tsx`)** — giải quyết `COMP-03`:
   - Tách `listRowBaseStyle` (`tva`) dùng chung cho `ActionRow`, `InfoRow`, `SwitchRow`, `RadioRow` (sửa luôn lỗi `SwitchRow` thiếu `opacity-40` khi `disabled`).
   - `ActionRow`: bắt buộc `onPress` (hoặc `disabled` vẫn giữ `Pressable` `accessibilityRole="button"`, bỏ hoàn toàn 8 chỗ `const noop = () => undefined` ở `AccountDetails`/`SettingsScreen`), mặc định `trailing="chevron"`, hỗ trợ `tone`, `size`, `leading`, `icon`, `title: ReactNode`, `subtitle?: ReactNode`, `value?: ReactNode`, `trailing?: 'chevron' | 'none' | ReactNode`.
   - `InfoRow`: static `View` thuần hiển thị (`title: ReactNode`, `subtitle?: ReactNode`, `value?: ReactNode`, `leading?`, `icon?`, `trailing?`, `size?`, `tone?`).
   - Bỏ `titleWeight`, `subtitleTone`, `subtitleLines` (chuyển 5 caller sang truyền `<Text>` cho `title`/`subtitle`).
   - Giữ `ListRow` làm alias tạm chỉ trong commit trung gian nếu cần, sau đó xoá hẳn khi 100% caller đã chuyển.
4. **Modal Route `AddWatchScreen` + `AddWatchProvider` (`screens/alerts/add-watch-screen.tsx`)** — giải quyết `STR-02`, `COMP-04`:
   - Route `src/app/(app)/add-watch.tsx` đọc `deviceId?: string` qua `firstParam`, đăng ký `<Stack.Screen name="add-watch" options={{ presentation: 'modal' }} />` trong `src/app/(app)/_layout.tsx`.
   - `AddWatchProvider` giữ state & queries (`homeQuery`, `deviceQuery(deviceId)`, ...), cung cấp `{ state, actions, meta }` cho:
     - `WatchTemplateList`
     - 3 explicit chooser variants (`DeviceChooser`, `EndsChooser`, `MinutesChooser`) thay cho `WatchChooser` 10 props.
     - 3 explicit config variants (`EventWatchConfig`, `LevelWatchConfig`, `ThresholdWatchConfig`) thay cho `WatchConfigure` 16 props.
5. **Decoupling & nhỏ khác (`COMP-05..07`)**:
   - `EyebrowCard`: đổi `href?: Href` → `onPress?: () => void`.
   - `ActivityRunRow`: đổi `router.push` trực tiếp → `onPress?: () => void`.
   - `PlanBuilder`: tách `PlanBuilderFooter`, giảm props bằng nhóm `planContext` rõ ràng.
   - `AccountScreen` / `AccountDetails`, `PrivacyScreen` / `WappiPrivacySection`, `HomeScreen` / `HomeMembersSection`, `NotificationsScreen` / `InboxBody`: bỏ truyền `UseQueryResult` làm prop; gộp tính toán derived flags vào 1 chỗ duy nhất.

## 3. Chuẩn hoá Dữ liệu, DTO, Stores & Boilerplate (`DATA-01..05`)

1. **Chuẩn hoá `camelCase` ở biên Zod schema (`DATA-01`):**
   - `lib/auth/service.ts` (`AuthUser`): `full_name -> fullName`, `is_active -> isActive` (transform ngay trong `userSchema` bằng `.transform()` hoặc mapper `toAuthUser`).
   - `features/profile/schemas.ts`: `toUserRead`, `toAccount` (`emailVerified`, `fullName`, `hasPassword`, `totpEnabled`, `googleLinked`), `toSession` (`lastAccess`), `toPasswordChangeResult` (`sessionsRevoked`), `toEmailChangeResult`, `toStepUpToken` (`expiresIn`), `toDeleteResult` (`sagaId`).
   - `features/notifications/schemas.ts`: `toNotificationPreferences` (`notifyAnomaly`, `notifyTier`, `weeklySummary` + mapper ngược `toPreferencesPatchBody` khi `PATCH`), `toInboxNotification` (`createdAt`, `sentAt`, `readAt`).
   - `features/privacy/schemas.ts`: `toPrivacy` (`levels[].keepDays`, `erasedBefore`, `canErase`), `toAiHome` (`aiDetailEffective`), `toOutbound` (`createdAt`). *Ngoại lệ giữ nguyên:* `export*Schema` trong `privacy/export.ts` (khớp JSON export của bản web).
   - `features/copilot/schemas.ts`: `watch` widget `ends_at -> endsAt`; SSE `meta`/`done` `conversation_id -> conversationId`, `message_id -> messageId`.
   - `features/household/schemas.ts`: `inviteSchema` `expires_at -> expiresAt`.
2. **`useLocale()` (`src/i18n/use-locale.ts`, `DATA-02`):**
   - Export `useLocale(): 'en' | 'vi'` (hoặc `string` resolved) thay thế 61 chỗ copy `i18n.resolvedLanguage ?? i18n.language` và 5 biến thể ad-hoc.
3. **Nâng cấp `QueryState` & `StaleQueryBanner` (`src/components/states/`, `DATA-03`):**
   - Định nghĩa structural type `QueryLike = { isError: boolean; error: unknown; fetchStatus: 'fetching' | 'paused' | 'idle'; data?: unknown; dataUpdatedAt?: number; refetch: () => unknown }` (không import `@tanstack/react-query`).
   - `QueryState` nhận `query?: QueryLike` hoặc `queries?: readonly QueryLike[]`, `onRetry?: () => void`, `skeleton: ReactNode`, `className?: string`.
   - Thêm `StaleQueryBanner` (`queries: readonly QueryLike[]`, `message?: string`) cho trường hợp `paused && dataUpdatedAt > 0` / `isRefetchError`.
   - Thêm pure helper `isQueryPending(q: QueryLike): boolean` trong `src/components/states/query-state.ts`.
4. **Thống nhất `copilot-thread-store.ts` (`DATA-04`):**
   - Đổi từ `createStore` (`zustand/vanilla`) sang `create<CopilotThreadState>()` chuẩn như 4 store còn lại; export `useCopilotThreadStore`; cập nhật `use-workspace-chat.ts`, `clearUserScope()`, và `tests/guards/structure.test.ts` (`R13`).
5. **Dọn `src/lib/` & micro-files (`STR-06`, `STR-07`, `DATA-05`):**
   - Tách `lib/feature-routes.ts` → `features/notifications/routes.ts` + `screens/wappi/widget-href.ts`.
   - Chuyển `lib/guest.ts` → `features/profile/guest.ts` (cập nhật `riskyPaths` + `.claude/rules/auth.md` trong cùng commit).
   - Chuyển `lib/app-info.ts` → `screens/settings/app-info.ts`.
   - Gom `device-forecast.ts`, `pricing.ts`, `profile-keys.ts` vào `src/lib/domain/` (rõ ràng là shared pure domain giữa ≥2 features).
   - Chuyển `asCssColor` từ `lib/nav-theme.ts` sang `lib/color.ts` (để `LineChart` không import `nav-theme`).
   - Tách `features/billing/schemas.ts` (373L) thành các file theo miền (`bill-schemas.ts`, `forecast-schemas.ts`) hoặc giữ dưới 250 dòng; bỏ `homeInitials` trùng trong `demo-homes-sheet.tsx`; dùng `<SectionLabel>` thống nhất ở 4 màn Settings; đổi `copilot/voice/voice-icon.tsx` → `copilot/components/action-icon.tsx`.

## 4. Hiệu năng RN, Hooks, Plugins, Tests & Docs (`PERF-01..04`, `HYG-01..05`, `DOC-01`)

1. **Virtualization (`PERF-01`):**
   - Chuyển sang `FlashList`: `notifications` (`inbox-body.tsx` + `inbox-groups.tsx` dùng flattened sections giống `AlertInboxList`), `devices` (`device-runs-screen.tsx`), `household` (`home-option-picker.tsx` bỏ `FlatList`), `plan-history-screen.tsx`, `past-bills-view.tsx`.
2. **Chart & List Memoization (`PERF-02`, `PERF-03`):**
   - `LineChart`: `useMemo` cho `data`, `domain`, `domainPadding`, `asCssColor`; hoist các mảng `intervals` hằng số ra ngoài component; tách math/helpers sang `line-chart-math.ts` để file xuống ~200 dòng.
   - `activity-screen.tsx`: ổn định `contentContainerStyle` và `renderItem`.
3. **Sửa 6 bug/smell trong hooks & effects (`PERF-04`):**
   - `use-pull-refresh.ts`: lưu `unsubscribe` vào ref và cleanup khi unmount.
   - `use-keyboard-visible.ts`: đổi sang `useState(() => Keyboard.isVisible())`.
   - `use-session-gate.ts`: chuyển `setSettled(true)` vào `useEffect`; không `clearUserScope()` khi chuyển `'stored' -> <userId>` (chỉ clear khi đổi giữa 2 `userId` khác nhau hoặc đăng xuất).
   - `use-billing-day.ts` & `new-plan-screen.tsx`: thêm ref/key ghi nhớ `periodEnd` đã invalidate để không lặp vô hạn khi backend chưa roll chu kỳ.
   - `workspace.tsx` & `use-chat-scroll.ts`: bỏ dep-less `useEffect`/`useLayoutEffect` ref-mirroring (dùng `useWappiActions` / event handler sạch).
   - `push-notifications.tsx`: bỏ `useEffect` sync derived `canOffer` vào Zustand store (điều kiện hiển thị đọc trực tiếp `open && canOffer`).
4. **Test, Plugin & Docs Hygiene (`HYG-01..05`, `DOC-01`):**
   - `jest.setup.ts`: sửa `interpolate` clamp hỗ trợ cả `output[0] > output[1]` (`Math.min(a, b)`..`Math.max(a, b)`) và ổn định `useDerivedValue` qua `useRef`.
   - `plugins/with-android-cmake-dir.js`: lọc `dirent.isDirectory()` + thêm `plugins/with-android-cmake-dir.test.ts`.
   - `package.json`: đổi `"typecheck": "tsc --noEmit"` (không gọi `expo customize tsconfig.json` trong lệnh kiểm tra).
   - `src/i18n/__tests__/locales.test.ts`: thêm kiểm tra parity `{{var}}` (với allowlist cho 1 trường hợp cố ý `alerts.tierSoon`) và cấm chuỗi rỗng.
   - `not-found-screen.tsx` & `greeting.tsx`: đổi bare `<Text>` sang `<Heading>` (đóng nợ trong `docs/debt.md`).
   - Cập nhật đồng bộ `docs/{architecture,components,design-system,performance,debt}.md` và `.claude/rules/{auth,data-layer,state,ui}.md`.

## Areas of concern (Rủi ro cần kiểm kỹ khi thực thi & review)

1. **`riskyPaths` (`.claude/rules/auth.md`):**
   - Chuyển `src/lib/guest.ts` → `src/features/profile/guest.ts` chạm `riskyPaths` (`sdlc.json` + `.claude/rules/auth.md` phải cập nhật cùng commit).
   - Chuẩn hoá `AuthUser` (`full_name -> fullName`, `is_active -> isActive`) chạm `src/lib/auth/service.ts` và `src/stores/auth-store.ts` (`riskyPaths` — cần test kỹ bootstrap, sign-in, sign-in-guest, logout).
   - Sửa `use-session-gate.ts` ảnh hưởng trực tiếp tới `clearUserScope()` khi đổi tài khoản — bắt buộc viết test đỏ cho cả 2 case: `'stored' -> userA` (KHÔNG clear) và `userA -> userB` (PHẢI clear).
2. **Đổi `AddWatchSheet` thành modal route `/(app)/add-watch`:**
   - Hành vi mở từ `AlertsScreen` và `DeviceDetailScreen` chuyển từ local state sang `router.push({ pathname: '/add-watch', params: { deviceId } })`; khi thành công gọi `router.back()` + `showSnackbar` + `usePushPromptStore.getState().request()`. Phải kiểm kỹ trên máy thật / emulator cả Android back button và swipe-down đóng modal.
   - `tests/routes/alerts.test.tsx` hiện test `AddWatchSheet` trực tiếp — phải cập nhật sang test `AddWatchScreen` + route `/add-watch`.
3. **Di chuyển `src/skin/` → `src/components/ui/skin/`:**
   - `eslint.config.js` ignore `src/components/ui/**` — nếu quên negation `!src/components/ui/skin/**`, 13 file skin sẽ mất lint!
   - `tests/guards/design-guard.test.ts` cho phép `dark:` dưới `src/components/ui/` — nếu quên loại trừ `src/components/ui/skin/`, guard sẽ mất tác dụng cho skin!
4. **Chuẩn hoá `snake_case -> camelCase` trên `profile`, `notifications`, `privacy`, `copilot`, `household`:**
   - Rất nhiều file test đang mock response ở tầng `api` hoặc `queryClient.setQueryData(...)` với shape cũ (`full_name`, `read_at`, `notify_anomaly`...) — TypeScript sẽ bắt hầu hết, nhưng các `jest.mock` trả `any` hoặc `as unknown` có thể lọt nếu không grep toàn repo.
   - Lưu ý phân biệt **request body gửi lên backend** (vẫn phải là `snake_case` theo OpenAPI) vs **domain object trả về cho UI** (`camelCase`).
5. **Gộp `BottomSheet` & tách `ListRow`:**
   - `BottomSheet` có 28 caller, `ListRow` có 105 JSX caller — phải giữ đủ accessibility (`accessibilityRole="button"`, `accessibilityLabel`, `testID="list-row-chevron"`, 48 dp touch target) để không vỡ UI hay test hiện có.
