# Architecture & Codebase Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended for independent phases/tasks) or `superpowers:executing-plans` (inline) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate all architectural debt in `wattprint-expo` so the repo matches `wattprint-nextjs`'s 5-layer clarity, applies `vercel-composition-patterns` and `vercel-react-native-skills` in code (not just docs), standardizes all read DTOs to `camelCase`, fixes real hook/list/test/plugin bugs, and aligns all docs and guards.

**Architecture:** Collapse top-level `src/skin/` into `src/components/ui/skin/` and dissolve `src/shell/` into `src/screens/layout/` (app-wired chrome), `src/components/layout/` (pure layout primitives), and a modal route `src/app/(app)/add-watch.tsx` (`AddWatchScreen`). Apply lifted providers (`WappiProvider`, `AddWatchProvider`), compound `BottomSheet`, and explicit `ActionRow`/`InfoRow` variants; standardize read DTOs to `camelCase` at Zod boundaries; virtualize unbounded lists with `FlashList`; and lock every rule in ESLint and `tests/guards/`.

**Tech Stack:** Expo SDK 58 (`~58.1.3`), React `19.3.0` (React Compiler), React Native `0.88.2`, Expo Router (`~58.1.0`), Uniwind `^1.13.0`, Gluestack UI `5.0.16`, `@shopify/flash-list 2.3.2`, Reanimated `4.7.1`, TanStack Query `^5.104.5`, Zustand `^5.0.16`, Zod `^4.6.7`, Jest + React Native Testing Library.

**Spec:** `docs/work/2026-12-16-architecture-cleanup/spec.md` (with `audit.md` and `intent.md`).

## Global Constraints

- Base commit: `f945aaa`. Verify gate after every task/phase: `pnpm format:check && pnpm check` (lint + typecheck + full Jest suite).
- Zero user-facing regressions: backend API contracts (request bodies remain `snake_case`), copy, and semantic design tokens do not change.
- Never edit upstream vendored logic in `src/components/ui/*/index.tsx` beyond the 1-line skin import path update.
- Keep `privacy/export.ts` JSON export schemas in `snake_case` (intentional parity with web export file format).
- Every `riskyPaths` move/edit (`lib/auth/service.ts`, `lib/guest.ts`, `stores/auth-store.ts`) updates `.claude/sdlc.json` and `.claude/rules/auth.md` in the same commit.
- Own components take `ref` as a prop and use React 19 `use()` (zero `forwardRef`, zero `useContext`); keep 48 dp touch targets (`min-h-12`) and accessibility roles/labels.
- Tests: write a failing test first for every new behavior or bug fix; test through public interfaces.

## Review Focus

1. **Skin guard & lint preservation after moving `src/skin/` → `src/components/ui/skin/`:** `eslint.config.js` ignores `src/components/ui/**` and `design-guard.test.ts` allows `dark:` under `src/components/ui/` — both MUST explicitly keep `src/components/ui/skin/` linted and `dark:`-banned (pinned in Task 1).
2. **`use-session-gate` stored-token-to-userId transition:** Transitioning from `'stored'` (bootstrapped token with `user: null`) to a resolved `userId` must NOT call `clearUserScope()`, while switching `userA -> userB` or signing out MUST call `clearUserScope()` (pinned in Task 12).
3. **`AddWatchScreen` modal route with cold cache & Android back:** Navigating to `/add-watch?deviceId=xyz` when `deviceQuery` is loading/paused or pressing back mid-save (`save.isPending`) must not crash or dismiss while saving (pinned in Task 4).
4. **DTO request-body vs response-domain split:** `PATCH /users/me/preferences` and `POST /alerts/watches` / `PATCH /homes/current` MUST still send `snake_case` JSON to the backend even after domain read types become `camelCase` (pinned in Task 9).
5. **Billing/plan rollover infinite-invalidation loop:** When `today > periodEnd` and the backend still returns the unrolled `periodEnd`, `useBillingCycleRefresh` and `NewPlanScreen` must invalidate at most once per `periodEnd` rather than looping on every render/refetch (pinned in Task 12).

---

## Phase 1: Structure, Layer Boundaries & Production Hygiene (`STR-01..08`, `HYG-02`, `HYG-03`)

### Task 1: Move `src/skin/` into `src/components/ui/skin/` (`STR-01`)

**Standards:** `.claude/rules/ui.md`

**Files:**
- Move: `src/skin/*.ts` (13 files) → `src/components/ui/skin/*.ts`
- Move: `src/skin/__tests__/skin.test.ts` → `src/components/ui/skin/__tests__/skin.test.ts`
- Modify: 13 files `src/components/ui/*/index.tsx` (1-line import `@/skin/<part>` → `@/components/ui/skin/<part>`)
- Modify: `eslint.config.js`, `eslint.boundaries.js`, `tests/guards/boundaries.test.ts`, `tests/guards/design-guard.test.ts`, `tests/guards/structure.test.ts`

**Interfaces:**
- Produces: `@/components/ui/skin/<part>` (identical exports to former `@/skin/<part>`); zero top-level `src/skin/` folder.

- [ ] **Step 1: Write failing guard assertions for `src/components/ui/skin/`**
  Update `tests/guards/boundaries.test.ts` and `tests/guards/design-guard.test.ts` to assert:
  - `src/components/ui/skin/button.ts` cannot import app layers (`components/shared`, `lib`, `features`, `screens`, `app`, `env`).
  - `src/lib/http.ts` cannot import `@/components/ui/skin/button`.
  - `findDesignViolations('src/components/ui/skin/button.ts', "const a = 'dark:bg-input/30';")` returns a violation (not exempt under `src/components/ui/`).
- [ ] **Step 2: Run guard tests to verify they fail**
  Run: `pnpm exec jest tests/guards/boundaries.test.ts tests/guards/design-guard.test.ts`
  Expected: FAIL on the new `src/components/ui/skin/` assertions.
- [ ] **Step 3: Move `src/skin/` → `src/components/ui/skin/` and update ESLint + guards + 13 UI imports**
  - Move all 13 skin files + `skin.test.ts`; remove `src/skin/`.
  - Update the 13 `src/components/ui/*/index.tsx` imports to `@/components/ui/skin/<part>`.
  - In `eslint.config.js`: update `ignores` from `'src/components/ui/**'` to `['src/components/ui/**', '!src/components/ui/skin/**']` so skin files remain type-checked, `no-deprecated`-checked, and `import/order`-checked.
  - In `eslint.boundaries.js`: replace `skin` top-level rules with `src/components/ui/skin/**` leaf boundary (forbids all app layers; only `src/components/ui/**` may import `@/components/ui/skin/*`).
  - In `tests/guards/design-guard.test.ts`: set `allowDark = file.startsWith('src/components/ui/') && !file.startsWith('src/components/ui/skin/')` and exempt `src/components/ui/skin/` from `OFF_SCALE` spacing check (matching prior behavior).
- [ ] **Step 4: Verify**
  Run: `pnpm exec jest src/components/ui/skin/__tests__/skin.test.ts tests/guards/boundaries.test.ts tests/guards/design-guard.test.ts` and `pnpm exec eslint --max-warnings 0 src/components/ui/skin`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(structure): move src/skin into src/components/ui/skin"`

---

### Task 2: Move 6 Test Fixtures Out of Production `src/`, Delete Empty `screens/app-header/`, Add Guard `R14` (`STR-04`, `STR-05`)

**Standards:** `.claude/rules/ui.md`, `.claude/rules/data-layer.md`

**Files:**
- Move: `src/screens/devices/components/device-screen-fixtures.tsx` → `src/test/fixtures/device-screen.tsx`
- Move: `src/screens/stats/components/stats-screen-fixtures.tsx` → `src/test/fixtures/stats-screen.tsx`
- Move: `src/screens/plan/plan-test-fixtures.ts` → `src/test/fixtures/plan.ts`
- Move: `src/features/devices/fixtures.ts` → `src/test/fixtures/devices.ts`
- Move: `src/features/energy/fixtures.ts` → `src/test/fixtures/energy.ts`
- Move: `src/features/household/fixtures.ts` → `src/test/fixtures/household.ts`
- Delete: empty directory `src/screens/app-header/`
- Modify: all ~30 test files importing those 6 fixtures, plus `tests/guards/structure.test.ts`

**Interfaces:**
- Produces: `R14` guard in `tests/guards/structure.test.ts` banning shipping `src/` imports of `@testing-library/*` or `@/test/*`.

- [ ] **Step 1: Write failing `R14` guard test in `tests/guards/structure.test.ts`**
  Add `noTestImportsInShipping(tree)` failing when any `isShipping(file)` imports `@testing-library/` or `@/test/`, with violation samples.
- [ ] **Step 2: Run guard test to verify it fails on the current tree**
  Run: `pnpm exec jest tests/guards/structure.test.ts`
  Expected: FAIL reporting `screens/devices/components/device-screen-fixtures.tsx` and `screens/stats/components/stats-screen-fixtures.tsx`.
- [ ] **Step 3: Move all 6 fixture files to `src/test/fixtures/`, update all test imports, remove `src/screens/app-header/`**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS (0 lint/typecheck errors, all suites green).
- [ ] **Step 5: Commit**
  `git commit -m "refactor(test): move test fixtures out of production src and add R14 guard"`

---

### Task 3: Reorganize Layout Chrome (`components/layout/` vs `screens/layout/`) (`STR-02` part 1, `STR-03`)

**Standards:** `.claude/rules/ui.md`, `.claude/rules/state.md`

**Files:**
- Move: `src/components/shared/header-button.tsx` → `src/components/layout/header-button.tsx`
- Move: `src/components/shared/safe-area.tsx` → `src/components/layout/safe-area.tsx`
- Create: `src/components/layout/app-header-view.tsx` (pure presentational header: `title`, `trailing?: ReactNode`, `leading?: ReactNode`)
- Move: `src/shell/home-gate.tsx` → `src/screens/layout/home-gate.tsx`
- Move: `src/shell/push-notifications.tsx` → `src/screens/layout/push-notifications.tsx`
- Move: `src/shell/app-header.tsx` → `src/screens/layout/app-header.tsx` (uses `AppHeaderView`)
- Move: `src/components/layout/floating-tab-bar.tsx` → `src/screens/layout/floating-tab-bar.tsx`
- Move: `src/components/layout/snackbar.tsx` → `src/screens/layout/snackbar-host.tsx`
- Move corresponding `__tests__/` files next to their new locations
- Modify: callers in `src/app/**/_layout.tsx`, 4 tab screens (`now`, `stats`, `money`, `devices`), `detail-header.tsx`, `sign-in-screen.tsx`, `no-home-screen.tsx`, and 6 screens importing `HeaderButton`
- Modify: `eslint.boundaries.js`, `tests/guards/boundaries.test.ts`

**Interfaces:**
- Produces:
  - `components/layout/`: pure presentational only (zero `features/`, `stores/`, `expo-router`).
  - `screens/layout/`: app-wired chrome allowed to be imported by `app/` (`_layout.tsx`) and tab screens (`app-header`).

- [ ] **Step 1: Write failing boundary tests in `tests/guards/boundaries.test.ts`**
  Assert `components/` cannot import `@/stores/*` or `expo-router` (except allowed `ui` if any), and `screens/layout/` cannot import `screens/<other>` or `app/`.
- [ ] **Step 2: Run boundary tests to verify they fail**
  Run: `pnpm exec jest tests/guards/boundaries.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Move pure layout primitives to `components/layout/` and app-wired chrome to `screens/layout/`, update all imports & `eslint.boundaries.js`**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(layout): separate pure components/layout from app-wired screens/layout"`

---

### Task 4: Convert `AddWatchSheet` into Modal Route `/(app)/add-watch` & Delete `src/shell/` (`STR-02` part 2, `COMP-04`)

**Standards:** `.claude/rules/ui.md`, `.claude/rules/data-layer.md`

**Files:**
- Create: `src/app/(app)/add-watch.tsx` (thin `AddWatchRoute` reading `deviceId` via `firstParam`)
- Create: `src/screens/alerts/add-watch-screen.tsx` + `src/screens/alerts/components/add-watch-provider.tsx`
- Create: `src/screens/alerts/components/watch-choosers.tsx` (`DeviceChooser`, `EndsChooser`, `MinutesChooser` — explicit variants replacing 10-prop `WatchChooser`)
- Create: `src/screens/alerts/components/watch-configs.tsx` (`EventWatchConfig`, `LevelWatchConfig`, `ThresholdWatchConfig` — explicit variants replacing 16-prop `WatchConfigure`)
- Move: `src/shell/components/watch-template-list.tsx` & `watch-sheet-skeletons.tsx` → `src/screens/alerts/components/`
- Delete: `src/shell/` directory completely
- Modify: `src/app/(app)/_layout.tsx` (register `<Stack.Screen name="add-watch" options={{ presentation: 'modal' }} />`)
- Modify: `src/screens/alerts/alerts-screen.tsx` & `src/screens/devices/device-detail-screen.tsx` (replace local `<AddWatchSheet>` state with `router.push({ pathname: '/add-watch', params: ... })`)
- Modify: `eslint.boundaries.js`, `tests/guards/boundaries.test.ts`, `tests/guards/structure.test.ts` (remove `shell` layer & `R8`, enforce `screens/layout/` sharing rule)
- Modify: `tests/routes/alerts.test.tsx`, create `src/screens/alerts/__tests__/add-watch-screen.test.tsx`

**Interfaces:**
- Consumes: `homeQuery()`, `deviceQuery(deviceId)`, `devicesQuery()`, `dailyStatsQuery()`, `pastBillsQuery()`, `currentBillQuery()`, `powerSeriesQuery()`, `overviewQuery()`, `useAddWatch`, `useSetDeviceEvent`.
- Produces:
  - Route `/(app)/add-watch` with optional query param `deviceId?: string`.
  - `AddWatchProvider` exposing `useAddWatchState()` and `useAddWatchActions()` (`{ state, actions, meta }`).

- [ ] **Step 1: Write failing tests in `src/screens/alerts/__tests__/add-watch-screen.test.tsx`**
  Cover:
  - Home mode (no `deviceId`): lists templates, configures threshold, saves, calls `router.back()` + snackbar + `usePushPromptStore`.
  - Device mode (`deviceId="dev-1"`): reads device from cache/query, handles loading/paused cold cache gracefully without crashing, selects event/level watch.
  - Back press while `save.isPending` is true does NOT call `router.back()`.
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm exec jest src/screens/alerts/__tests__/add-watch-screen.test.tsx`
  Expected: FAIL (module not found).
- [ ] **Step 3: Implement `AddWatchProvider`, explicit chooser/config variants, `AddWatchScreen`, and `src/app/(app)/add-watch.tsx`**
  Update `src/app/(app)/_layout.tsx`, `alerts-screen.tsx`, `device-detail-screen.tsx`, and `tests/routes/alerts.test.tsx`. Delete `src/shell/` and update `eslint.boundaries.js` + `tests/guards/{boundaries,structure}.test.ts`.
- [ ] **Step 4: Verify**
  Run: `pnpm format:check && pnpm check`
  Expected: PASS. Zero references to `@/shell` remain in repo.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(alerts): move add-watch flow to modal route with provider and remove src/shell"`

---

## Phase 2: Vercel Composition Patterns (`COMP-01..07`, `PERF-02` part 1)

### Task 5: Compound `BottomSheet` (`BottomSheetContext` + React 19 `use()`) (`COMP-02`)

**Standards:** `.claude/rules/ui.md`

**Files:**
- Modify: `src/components/shared/bottom-sheet.tsx`
- Delete: `src/components/shared/sheet-header.tsx` (and fold its tests into `src/components/shared/__tests__/bottom-sheet.test.tsx`)
- Modify: all 28 `BottomSheet` callers across `src/features/`, `src/screens/` (migrate to compound parts and replace raw `ScrollView` inside sheets with `BottomSheetScrollBody`)

**Interfaces:**
- Produces in `src/components/shared/bottom-sheet.tsx`:
  - `BottomSheet({ open, onClose, handle?, accessibilityLabel?, contentClassName?, children })` (provides `BottomSheetContext` with `{ onClose }`)
  - `BottomSheetHeader({ title, closeLabel, onClose?, trailing? })` (reads default `onClose` via React 19 `use(BottomSheetContext)`)
  - `BottomSheetConfirmAction({ onPress, label, busy? })`
  - `BottomSheetBody({ className?, children })`
  - `BottomSheetScrollBody({ className?, contentClassName?, children })` (uses `ActionsheetScrollView`)

- [ ] **Step 1: Write failing tests in `src/components/shared/__tests__/bottom-sheet.test.tsx`**
  Assert: `BottomSheetHeader` triggers `BottomSheet`'s `onClose` via context when `onClose` is omitted, respects explicit `onClose` override (step-back), renders `BottomSheetConfirmAction` spinner when `busy`, and throws if `BottomSheetHeader` is rendered outside `<BottomSheet>`.
- [ ] **Step 2: Run test to verify it fails**
  Run: `pnpm exec jest src/components/shared/__tests__/bottom-sheet.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement compound `BottomSheet` parts, migrate all 28 callers (including the 2 `money` sheets and raw `ScrollView` sheets), delete `sheet-header.tsx`**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(ui): convert BottomSheet and SheetHeader to compound component"`

---

### Task 6: Explicit `ActionRow` & `InfoRow` + Unified Row Shell (`COMP-03`)

**Standards:** `.claude/rules/ui.md`

**Files:**
- Modify: `src/components/shared/list-group.tsx`, `src/components/shared/switch-row.tsx`, `src/components/shared/radio-row.tsx`
- Modify: callers across `src/screens/` and `src/features/` (105 `ListRow` sites → `ActionRow` or `InfoRow`; remove `const noop = () => undefined` in `account-details.tsx` and `settings-screen.tsx`)
- Modify: `src/components/shared/__tests__/list-group.test.tsx`, `switch-row.test.tsx`, `radio-row.test.tsx`

**Interfaces:**
- Produces in `src/components/shared/list-group.tsx`:
  - `listRowBaseStyle` (`tva` shared by `ActionRow`, `InfoRow`, `SwitchRow`, `RadioRow`)
  - `ListGroup`, `RowChevron`
  - `ActionRow({ title: ReactNode, onPress, disabled?, subtitle?, value?, icon?, leading?, trailing?, size?, tone?, accessibilityLabel?, testID?, className? })` — always renders `<Pressable accessibilityRole="button" disabled={disabled}>` even when `disabled` is true (no `noop` needed).
  - `InfoRow({ title: ReactNode, subtitle?, value?, icon?, leading?, trailing?, size?, tone?, accessibilityLabel?, testID?, className? })` — static `<View>`, no interactive props.

- [ ] **Step 1: Write failing tests**
  - `list-group.test.tsx`: `ActionRow` with `disabled` keeps `accessibilityRole="button"` and `opacity-40`; `InfoRow` renders non-pressable `<View>` with `title: ReactNode` & `value`.
  - `switch-row.test.tsx`: `SwitchRow` with `disabled` applies `opacity-40` from shared `listRowBaseStyle`.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest src/components/shared/__tests__/list-group.test.tsx src/components/shared/__tests__/switch-row.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement `listRowBaseStyle`, `ActionRow`, `InfoRow`, update `SwitchRow` & `RadioRow`, migrate all 105 `ListRow` callers, remove `ListRow` and `noop` workarounds**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(ui): split ListRow into ActionRow and InfoRow with shared row shell"`

---

### Task 7: Lift Wappi Workspace State into Split `WappiProvider` & Fix `ChatList`/`AnswerCard` Perf (`COMP-01`, `PERF-02`, `PERF-04` part)

**Standards:** `.claude/rules/ui.md`, `.claude/rules/state.md`

**Files:**
- Create: `src/screens/wappi/components/wappi-provider.tsx`
- Modify: `src/screens/wappi/components/workspace.tsx`, `workspace-header.tsx`, `workspace-body.tsx`, `chat-list.tsx`, `answer-card.tsx`, `workspace-composer.tsx`, `workspace-sheets.tsx`, `conversation-sheet.tsx`, `greeting.tsx` (`<Heading>`)
- Modify: `src/screens/wappi/use-chat-scroll.ts` (remove dep-less `useLayoutEffect` ref mirror)
- Test: `src/screens/wappi/components/__tests__/workspace.test.tsx`, `chat-list.test.tsx`, `answer-card.test.tsx`

**Interfaces:**
- Produces in `src/screens/wappi/components/wappi-provider.tsx`:
  - `WappiProvider({ home, children })`
  - `useWappiActions()` (stable actions + `meta`: `home`, `lang`, `focused`, `tabBarSpace` — never changes during token streaming)
  - `useWappiState()` (reactive UI state: `messages`, `isReplying`, `live`, `consent`, `draft`, `voice`, `sheet`, `endedWatches`, `ratingPending`, errors)

- [ ] **Step 1: Write failing tests**
  - Verify `WappiProvider` throws outside provider, and updating streaming `live` text does NOT change `useWappiActions()` reference identity.
  - Verify `AnswerCard` for `phase === 'done'` does NOT mount `ElapsedTimer` interval.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest src/screens/wappi/`
  Expected: FAIL.
- [ ] **Step 3: Implement `WappiProvider` and refactor Wappi children**
  - Remove 50+ prop drilling from `workspace.tsx`; eliminate dep-less `useEffect` (`workspace.tsx:164-167`) and `useLayoutEffect` (`workspace.tsx:128-131`, `use-chat-scroll.ts:24-26`).
  - Remove `extraData={renderItem}` (17-dep `useCallback`) in `chat-list.tsx`; stabilize `edit` callbacks in `conversation-sheet.tsx`.
  - Extract `<ElapsedTimer startedAt={...} />` inside `answer-card.tsx`; hoist Reanimated `FadeIn` entering factories outside `.map()`; route snackbar via `useWappiActions().notify` instead of importing `showSnackbar` inside `AnswerCard`.
  - Replace bare `<Text>` in `greeting.tsx` with `<Heading>`.
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(wappi): lift workspace state into WappiProvider and optimize FlashList cells"`

---

### Task 8: Decouple `EyebrowCard`, `ActivityRunRow`, `PlanBuilder`, and Eliminate `UseQueryResult` Prop Drilling (`COMP-05`, `COMP-06`, `COMP-07`, `HYG-05`)

**Standards:** `.claude/rules/ui.md`

**Files:**
- Modify: `src/components/shared/eyebrow-card.tsx` (`href?: Href` → `onPress?: () => void`; update its 2 callers in `plan-card.tsx`, `money-screen.tsx`)
- Modify: `src/features/energy/components/activity-run-row.tsx` (`router.push` → `onPress?: () => void`; update callers)
- Create: `src/screens/plan/components/plan-builder-footer.tsx`; modify `src/screens/plan/components/plan-builder.tsx`
- Modify: `src/screens/settings/account-screen.tsx` & `components/account-details.tsx` (single derived `accountSummary` object, zero `UseQueryResult` props, zero duplicate `hasPassword`/`totpEnabled`/`googleLinked`/`email`/`fullName`)
- Modify: `src/screens/settings/privacy-screen.tsx` & `components/wappi-privacy-section.tsx` (zero `UseQueryResult` props, single `isOwner` & `showMappedError`)
- Modify: `src/screens/settings/home-screen.tsx` & `components/home-members-section.tsx` (pass narrowed member state, not `UseQueryResult`; inline 10-line `member-search.ts`)
- Modify: `src/screens/notifications/notifications-screen.tsx` & `components/inbox-body.tsx` (pass narrowed inbox data/status, not `UseQueryResult`)
- Modify: `src/screens/not-found/not-found-screen.tsx` (bare `<Text>` → `<Heading>` & UI `<Text>`, closing `docs/debt.md:10`)
- Modify: 4 settings screens (`home-screen`, `home-members-section`, `notifications-screen`, `wappi-privacy-section`) to reuse `<SectionLabel>`

**Interfaces:**
- Produces: Zero `expo-router` imports in `src/components/`; zero `UseQueryResult` props in `AccountDetails`, `WappiPrivacySection`, `HomeMembersSection`, `InboxBody`.

- [ ] **Step 1: Write failing tests**
  - `eyebrow-card.test.tsx`: calls `onPress` when tapped (no `expo-router` mock needed).
  - `not-found-screen.test.tsx`: renders `<Heading>` instead of bare RN `<Text>`.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest src/components/shared/__tests__/eyebrow-card.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Apply decoupling & cleanup edits across the listed files**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(composition): decouple router/query props and remove duplicate settings derivations"`

---

## Phase 3: Data Layer, DTO `camelCase`, Stores & Boilerplate (`DATA-01..05`, `STR-06`, `STR-07`, `STR-08`)

### Task 9: Standardize All Remaining Read DTOs to `camelCase` at Zod Boundary (`DATA-01`)

**Standards:** `.claude/rules/auth.md`, `.claude/rules/data-layer.md`, `.claude/rules/state.md`

**Files:**
- Modify (`riskyPaths`): `src/lib/auth/service.ts` (`AuthUser`: `fullName`, `isActive`), `src/stores/auth-store.ts` (type consumers)
- Modify: `src/features/profile/{schemas,api}.ts` + `hooks/use-current-account.ts` + `components/{email-sheet,password-sheet}.tsx`
- Modify: `src/features/notifications/{schemas,api,inbox}.ts` + `hooks/use-inbox-mutations.ts` + `components/notification-row.tsx`
- Modify: `src/features/privacy/{schemas,api,summary,outbound}.ts` + `hooks/use-privacy-actions.ts` + `components/retention-sheet.tsx` *(keep `export*Schema` in `privacy/export.ts` snake_case)*
- Modify: `src/features/copilot/{schemas,chat/stream,chat/use-chat,voice/use-voice-session}.ts` + `screens/wappi/components/widgets/watch-widget.tsx`
- Modify: `src/features/household/{schemas,api}.ts` (`invite.expiresAt`) + `components/home-invite-card.tsx`
- Modify: affected screens (`account-screen`, `account-details`, `settings-screen`, `sessions-screen`, `notifications-screen`, `privacy-screen`, `wappi-privacy-section`, `inbox-groups`, `app-header`) and all corresponding `__tests__/` files

**Interfaces:**
- Produces: 100% `camelCase` read domain types across all 12 features (`fullName`, `isActive`, `emailVerified`, `hasPassword`, `totpEnabled`, `googleLinked`, `sessionsRevoked`, `lastAccess`, `expiresIn`, `sagaId`, `notifyAnomaly`, `notifyTier`, `weeklySummary`, `createdAt`, `sentAt`, `readAt`, `keepDays`, `erasedBefore`, `canErase`, `aiDetailEffective`, `endsAt`, `conversationId`, `messageId`, `expiresAt`).
- Preserves: `snake_case` wire request bodies on `PATCH /users/me/preferences`, `PATCH /users/me`, `PATCH /privacy/ai-detail`, `POST /alerts/watches`, `PATCH /homes/current`, `POST /plans`.

- [ ] **Step 1: Write failing schema/API unit tests**
  In `features/{profile,notifications,privacy,copilot,household}/__tests__/` and `lib/auth/__tests__/service.test.ts`, assert:
  - Raw backend `snake_case` JSON parses into `camelCase` domain objects.
  - `updateNotificationPreferences({ notifyAnomaly: false })` sends `{ notify_anomaly: false }` over HTTP.
- [ ] **Step 2: Run schema/API tests to verify they fail**
  Run: `pnpm exec jest src/lib/auth/__tests__/service.test.ts src/features/profile/__tests__/api.test.ts src/features/notifications/__tests__/api.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Add Zod `.transform()` / `to*` mappers for all 5 features + `AuthUser`, update all production callers and test mocks**
  Run a repo-wide grep for every migrated `snake_case` field to confirm zero stale UI reads remain (outside `api.ts` request bodies, `schemas.ts` raw input shapes, and `privacy/export.ts`).
- [ ] **Step 4: Verify**
  Run: `pnpm format:check && pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(dto): normalize remaining feature and auth read DTOs to camelCase"`

---

### Task 10: Add `useLocale()`, Upgrade `QueryState` + `StaleQueryBanner`, Unify `useCopilotThreadStore` (`DATA-02`, `DATA-03`, `DATA-04`)

**Standards:** `.claude/rules/state.md`, `.claude/rules/data-layer.md`, `.claude/rules/ui.md`

**Files:**
- Create: `src/i18n/use-locale.ts` + `src/i18n/__tests__/use-locale.test.ts`
- Modify: `src/components/states/query-state.tsx` (structural `QueryLike` type without `@tanstack/react-query`, support `queries?: readonly QueryLike[]`, `onRetry?`, export `isQueryPending`)
- Create: `src/components/states/stale-query-banner.tsx` + tests in `src/components/states/__tests__/states.test.tsx`
- Modify: `src/stores/copilot-thread-store.ts` (standard `create<CopilotThreadState>()` exporting `useCopilotThreadStore`), `src/lib/auth/session.ts`, `src/screens/wappi/use-workspace-chat.ts`, `src/features/copilot/voice/{use-chat-voice,use-voice-session}.ts`, `tests/guards/structure.test.ts` (`R13`)
- Modify: 61 locale call sites → `useLocale()` and ~42 hand-rolled `fetchStatus === 'paused'` sites → `QueryState` / `StaleQueryBanner` / `isQueryPending`

**Interfaces:**
- Produces:
  - `useLocale(): 'en' | 'vi'`
  - `QueryState({ query?, queries?, onRetry?, skeleton, className? })`, `StaleQueryBanner({ queries, className? })`, `isQueryPending(q: QueryLike): boolean`
  - `useCopilotThreadStore` (standard Zustand hook + `.getState().reset()`)

- [ ] **Step 1: Write failing tests**
  - `use-locale.test.ts`: returns `'vi'` or `'en'` from `resolvedLanguage` / `language`.
  - `states.test.tsx`: `QueryState` with `queries={[q1, q2]}` renders `ErrorState` with combined `onRetry` when any errors, `OfflineState` when any is paused without data, `skeleton` otherwise; `StaleQueryBanner` renders info banner when `paused && dataUpdatedAt > 0`.
  - `copilot-thread-store.test.ts`: works via `useCopilotThreadStore` selector and `.getState().reset()`.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest src/i18n/__tests__/use-locale.test.ts src/components/states/__tests__/states.test.tsx src/stores/__tests__/copilot-thread-store.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `useLocale`, upgraded `QueryState`/`StaleQueryBanner`, and `useCopilotThreadStore`; migrate callers across screens & features**
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(shared): add useLocale, multi-query QueryState, and standard Zustand copilot store"`

---

### Task 11: Clean `src/lib/` Domain Leaks, Split Oversized `billing/schemas.ts`, Fix Feature Placement (`STR-06`, `STR-07`, `STR-08`, `DATA-05`)

**Standards:** `.claude/rules/auth.md`, `.claude/rules/data-layer.md`

**Files:**
- Split & Delete `src/lib/feature-routes.ts` → `src/features/notifications/routes.ts` + `src/screens/wappi/widget-href.ts`
- Move (`riskyPaths`): `src/lib/guest.ts` (+ test) → `src/features/profile/guest.ts` (+ test); update `.claude/sdlc.json` & `.claude/rules/auth.md` in same commit
- Move: `src/lib/app-info.ts` → `src/screens/settings/app-info.ts`
- Move: `src/lib/{device-forecast,pricing,profile-keys}.ts` (+ tests) → `src/lib/domain/{device-forecast,pricing,profile-keys}.ts` (+ tests)
- Extract: `asCssColor` from `src/lib/nav-theme.ts` → `src/lib/color.ts` (update `line-chart.tsx` & `nav-theme.ts`)
- Split: `src/features/billing/schemas.ts` (373L) → `bill-schemas.ts` + `forecast-schemas.ts` (keeping `schemas.ts` small or updating imports directly — no barrel file)
- Move: `src/features/copilot/voice/voice-icon.tsx` → `src/features/copilot/components/action-icon.tsx`
- Modify: `src/features/household/components/demo-homes-sheet.tsx` (reuse `initialsOf` from `lib/initials.ts` instead of duplicate `homeInitials`)
- Inline trivial single-use micro-files where appropriate (`screens/plan/use-plan-home.ts`)

**Interfaces:**
- Produces: Clean `src/lib/` (infra & pure utilities) + explicit `src/lib/domain/` (only truly cross-feature pure domain modules); zero single-owner domain files left in `src/lib/`.

- [ ] **Step 1: Update imports and move/split files cleanly (preserving every existing unit test)**
- [ ] **Step 2: Update `.claude/sdlc.json` and `.claude/rules/auth.md` for `guest.ts` path change**
- [ ] **Step 3: Verify**
  Run: `pnpm format:check && pnpm check`
  Expected: PASS.
- [ ] **Step 4: Commit**
  `git commit -m "refactor(lib): relocate single-owner domain modules out of src/lib and split billing schemas"`

---

## Phase 4: RN Performance, Hook Bugs, Test/Plugin Hygiene & Docs (`PERF-01`, `PERF-03`, `PERF-04`, `HYG-01..04`, `DOC-01`)

### Task 12: Fix 5 Real Hook & Effect Bugs (`PERF-04`)

**Standards:** `.claude/rules/auth.md`, `.claude/rules/state.md`, `.claude/rules/data-layer.md`

**Files:**
- Modify: `src/hooks/use-pull-refresh.ts` + `__tests__/use-pull-refresh.test.ts`
- Modify: `src/hooks/use-keyboard-visible.ts` + `__tests__/use-keyboard-visible.test.ts`
- Modify: `src/hooks/use-session-gate.ts` + `__tests__/use-session-gate.test.ts`
- Modify: `src/features/billing/hooks/use-billing-day.ts` + `__tests__/use-billing-day.test.ts`
- Modify: `src/screens/plan/new-plan-screen.tsx` + `__tests__/new-plan-screen.test.tsx`
- Modify: `src/screens/layout/push-notifications.tsx` + `__tests__/push-notifications.test.tsx`

**Interfaces:**
- Preserves public hook signatures; fixes internal lifecycle bugs.

- [ ] **Step 1: Write failing tests for all 5 bugs**
  1. `use-pull-refresh.test.ts`: unmounting while refresh promise is pending calls `onlineManager` unsubscribe.
  2. `use-session-gate.test.ts`: transitioning `'stored' -> 'user-1'` does NOT call `clearUserScope()`; `'user-1' -> 'user-2'` DOES call `clearUserScope()`; no `setState` called synchronously during render.
  3. `use-billing-day.test.ts` & `new-plan-screen.test.tsx`: when `today > periodEnd` persists across re-renders with the same `periodEnd`, `invalidateQueries` / `refreshBasis` is called **once**, not on every render.
  4. `push-notifications.test.tsx`: sheet hides immediately when `canOffer` becomes `false` without a `useEffect` mutating Zustand store.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest src/hooks/__tests__/ src/features/billing/hooks/__tests__/use-billing-day.test.ts src/screens/layout/__tests__/push-notifications.test.tsx`
  Expected: FAIL on the new assertions.
- [ ] **Step 3: Implement minimal fixes in all 6 files**
  - `use-pull-refresh.ts`: store `unsubscribe` in a ref and call it in unmount cleanup.
  - `use-keyboard-visible.ts`: `useState(() => Keyboard.isVisible())`.
  - `use-session-gate.ts`: move `setSettled(true)` into `useEffect`; only clear when `previous !== null && previous !== 'stored' && previous !== scope` (or on sign-out).
  - `use-billing-day.ts` & `new-plan-screen.tsx`: track `invalidatedPeriodEndRef` so each stale `periodEnd` invalidates at most once.
  - `push-notifications.tsx`: render `<BottomSheet open={open && canOffer} ... />` and remove the derived-state `useEffect`.
- [ ] **Step 4: Verify**
  Run: `pnpm check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "fix(hooks): fix pull-refresh leak, session-gate scope transition, and rollover loop"`

---

### Task 13: Virtualize Unbounded Lists with `FlashList` & Memoize `LineChart` (`PERF-01`, `PERF-03`)

**Standards:** `.claude/rules/ui.md`

**Files:**
- Modify: `src/screens/notifications/components/inbox-body.tsx` & `inbox-groups.tsx` (flatten sections into `FlashList` with `getItemType` like `AlertInboxList`)
- Modify: `src/screens/devices/device-runs-screen.tsx` (`FlashList` for `cycles`)
- Modify: `src/features/household/components/home-option-picker.tsx` (replace lone `FlatList` with `FlashList` + memoized `renderItem`)
- Modify: `src/screens/plan/plan-history-screen.tsx` & `src/screens/money/components/past-bills-view.tsx` (`FlashList`)
- Modify: `src/screens/activity/activity-screen.tsx` (stabilize `contentContainerStyle` and `renderItem`)
- Create: `src/components/charts/line-chart-math.ts`; modify `src/components/charts/line-chart.tsx` (extract pure math so `.tsx` drops from 330L to ~200L; `useMemo` for `data`, `domain`, `domainPadding`, `asCssColor`; hoist `intervals` constants)

**Interfaces:**
- Preserves existing screen/component props and testIDs; eliminates all unbounded `ScrollView + .map()` and the last `FlatList`.

- [ ] **Step 1: Add/update unit tests for `line-chart-math.ts` and verify existing screen tests for notifications, device-runs, home-option-picker, plan-history, bills**
- [ ] **Step 2: Implement `FlashList` migrations and `LineChart` memoization/extraction**
- [ ] **Step 3: Verify**
  Run: `pnpm check`
  Expected: PASS. Confirm `grep -rn "FlatList" src/` returns 0 non-test matches outside `components/ui/`.
- [ ] **Step 4: Commit**
  `git commit -m "perf(lists): virtualize unbounded lists with FlashList and memoize LineChart"`

---

### Task 14: Fix `jest.setup.ts`, Plugin Test, `typecheck` Script, i18n Placeholder Guard & Sync All Docs (`HYG-01..04`, `DOC-01`)

**Standards:** `.claude/rules/ui.md`, `.claude/rules/data-layer.md`, `.claude/rules/state.md`, `.claude/rules/auth.md`

**Files:**
- Modify: `jest.setup.ts` (fix inverted-range `interpolate` clamp + `useRef` in `useDerivedValue`)
- Modify: `plugins/with-android-cmake-dir.js` (`withFileTypes: true` directory filter); create `plugins/with-android-cmake-dir.test.ts`
- Modify: `package.json` (`"typecheck": "tsc --noEmit"`)
- Modify: `src/i18n/__tests__/locales.test.ts` (add `{{var}}` placeholder parity check with explicit allowlist for `alerts.tierSoon`, plus non-empty string check)
- Modify: `docs/architecture.md`, `docs/components.md`, `docs/design-system.md`, `docs/performance.md`, `docs/debt.md` (close `not-found-screen` debt; sync all drifted sections & new 5-layer layout)
- Modify: `.claude/rules/{ui,data-layer,state,auth}.md` (remove `src/shell` references, add `src/screens/layout` & `src/components/ui/skin`)

**Interfaces:**
- Produces: 100% doc-to-code parity verified by `tests/guards/docs-links.test.ts` and `pnpm check`.

- [ ] **Step 1: Write failing tests**
  - `plugins/with-android-cmake-dir.test.ts`: ignores non-directory files and picks highest semantic cmake version.
  - `src/i18n/__tests__/locales.test.ts`: flags missing/mismatched `{{var}}` placeholder or empty translation string.
- [ ] **Step 2: Run tests to verify they fail**
  Run: `pnpm exec jest plugins/with-android-cmake-dir.test.ts src/i18n/__tests__/locales.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement fixes in `jest.setup.ts`, `plugins/with-android-cmake-dir.js`, `package.json`, `locales.test.ts`, and update all `docs/*.md` + `.claude/rules/*.md`**
- [ ] **Step 4: Full final verification**
  Run: `pnpm format:check && pnpm check` and `npx expo-doctor`
  Expected: PASS (0 errors, 0 warnings, all guard & doc-link tests green).
- [ ] **Step 5: Commit**
  `git commit -m "chore(hygiene): fix jest/plugin/typecheck/i18n guards and sync architecture docs"`

---

## Verification & SDLC Review Gate (Post-Build)

- Run `sdlc:verifier` on Android emulator / device covering: tab navigation (`AppHeader` + `FloatingTabBar`), modal route `/add-watch` (open from Alerts and from Device Detail, Android back button while idle & while saving), Wappi streaming + conversation sheet, Settings/Account/Privacy/Notifications screens, and `FlashList` scrolling on Inbox & Device Runs.
- Run **R1 (full)** fresh reviewer (`mode: full`) with review package from base `f945aaa`, `spec.md`, and `plan.md`.
- Fix Must/Should findings in one pass (with failing tests first), run scoped **R2** (and **R3** only if needed; cap = 3 rounds).
- Record all rounds, snapshots, rulings, and device verification in `docs/work/2026-12-16-architecture-cleanup/review.md`.
