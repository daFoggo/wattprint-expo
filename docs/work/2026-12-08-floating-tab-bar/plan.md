# Floating tab bar Implementation Plan

> Build role: inline (sdlc lane L, `providers` empty). Steps use checkbox syntax.

**Goal:** iOS keeps the native tab bar, icon only, minimising on scroll; Android gets the mock's flat floating capsule
that collapses on scroll down.

**Architecture:** route file split `_layout.ios.tsx` (NativeTabs) / `_layout.tsx` (expo-router JS `Tabs` with a custom
`tabBar`). A small Zustand store turns scroll offsets into `collapsed`; tab screens report offsets and keep a bottom
spacer from `useTabBarInset()`.

**Tech Stack:** expo-router 58 (`expo-router/native-tabs`, `expo-router/js-tabs`), Reanimated 4.7 layout animations,
expo-symbols, Uniwind, Zustand 5, jest-expo.

**Spec:** docs/work/2026-12-08-floating-tab-bar/spec.md

## Global Constraints

- No new dependency. Uniwind classes and tokens only (design-guard: no hex, `rgb()`, `*Color` literals).
- 48 dp touch targets, `accessibilityRole` and labels from existing `tabs.*` keys. No new i18n keys.
- Kebab-case files; `src/app` holds routes only; `stores`/`hooks` never import `components`.
- Bar: 296 × 52 dp, padding 6/4, `bg-card rounded-full`; selected `bg-muted` 40 dp tall; icon 24 dp; bottom
  `max(insets.bottom, 16)`; collapse thresholds: top zone 24 dp, step 12 dp; collapsed capsule 52 dp at left 20 dp;
  transition 220 ms.

## Review Focus

- Switching tabs while collapsed: the new tab must show the expanded bar, and its first scroll event must not count as a
  jump from the old tab's offset (Task 1 test `tab change resets`).
- Overscroll / pull-to-refresh gives negative offsets: must read as top zone, expanded (Task 1 test `negative offset`).
- Keyboard open on Wappi: bar gone and no empty inset under the composer (Task 2 test, Task 5 device check).
- Narrow screens (320 dp): the bar must not overflow (Task 3: `maxWidth` = width − 32 in the test).
- TalkBack: collapsed capsule must still announce the selected tab and act on tap (Task 3 test `collapsed`).

---

### Task 1: scroll-to-collapse store

**Files:** Create `src/stores/tab-bar-store.ts`, Test `src/stores/tab-bar-store.test.ts`

**Interfaces — Produces:**
- `type ScrollState = { collapsed: boolean; lastY: number | null }`
- `nextScroll(state: ScrollState, y: number): ScrollState` (pure)
- `useTabBarStore` with `collapsed`, `lastY`, `scrolled(y: number): void`, `expand(): void` (expand sets
  `collapsed: false, lastY: null`).

- [ ] Step 1: tests on `nextScroll`: first offset only recorded (`{false,null}`, 300 → `{false,300}`); down 13 from
      100 → collapsed, lastY 113; down 5 → unchanged incl. lastY 100, then down 8 more (total 13) → collapsed;
      up 13 → expanded; `y ≤ 24` → expanded even if collapsed; negative offset → expanded; store `expand()` resets
      `lastY` to null (tab change resets).
- [ ] Step 2: run `pnpm exec jest src/stores/tab-bar-store.test.ts` → FAIL (module missing).
- [ ] Step 3: implement. Return the same object when nothing changes so Zustand skips renders.
- [ ] Step 4: rerun → PASS.

### Task 2: keyboard and inset hooks

**Files:** Create `src/hooks/use-keyboard-visible.ts`, `src/hooks/use-tab-bar-inset.ts`
(built: one file with a `Platform.OS` check instead of an iOS twin file, so Jest covers both); Test `src/hooks/use-tab-bar-inset.test.ts`

**Interfaces — Produces:** `useKeyboardVisible(): boolean`; `TAB_BAR_HEIGHT = 52`; `tabBarBottom(insetBottom: number)
=> Math.max(insetBottom, 16)` (exported from `use-tab-bar-inset.ts`); `useTabBarInset(): number` =
`tabBarBottom(bottom) + 52 + 16`, 0 while the keyboard is shown; the iOS branch returns 0.

- [ ] Step 1: test `useTabBarInset` (`Platform.OS` replaced per test,
      keyboard hook mocked): zero insets → 84; keyboard shown → 0.
- [ ] Step 2: FAIL. Step 3: implement (`Keyboard.addListener('keyboardDidShow'|'keyboardDidHide')`, remove on unmount).
- [ ] Step 4: PASS.

### Task 3: FloatingTabBar

**Files:** Create `src/components/floating-tab-bar.tsx`, Test `src/components/floating-tab-bar.test.tsx`;
Modify `jest.setup.ts` (Reanimated mock: add `LinearTransition: chain`, `ReduceMotion: { System: 'system' }`).

**Interfaces — Consumes:** Task 1 store, Task 2 `useKeyboardVisible`, `tabBarBottom`, `TAB_BAR_HEIGHT`.
**Produces:** `FloatingTabBar(props: BottomTabBarProps)` from `expo-router/js-tabs`.

- [ ] Step 1: tests with a fake `state` (5 routes, index 1), `descriptors` (options `title` = label), and
      `navigation` (`emit` jest.fn returning `{ defaultPrevented: false }`, `navigate` jest.fn):
      - five `tab` roles with labels, the second `selected`; `tablist` role present;
      - press "Thống kê" → `emit({type:'tabPress', target, canPreventDefault:true})`, `navigate('stats')`;
        press the focused tab → no navigate; long press → `emit` `tabLongPress`;
      - store `collapsed: true` → only one `tab` (the selected) is rendered; pressing it sets `collapsed` false;
      - keyboard shown (keyboard hook mocked) → renders nothing;
      - focus index changes (rerender with index 2) → store `collapsed` false.
- [ ] Step 2: FAIL. Step 3: implement. Labels come from `descriptors[key].options.title`; icons from a map keyed by route
      name (`index: bolt, money: receipt_long, stats: bar_chart, devices: power`, `wappi`: PNG). `SymbolView` wrapped
      with `withUniwind`, colour via `tintColorClassName="accent-foreground"` (check expo-symbols prop name). Cells
      `Animated.View` with `entering={FadeIn.duration(220)}`, `exiting={FadeOut.duration(120)}`; capsule
      `layout={LinearTransition.duration(220).reduceMotion(ReduceMotion.System)}`. Wrapper absolute, `pointerEvents="box-none"`,
      fade via Uniwind gradient classes (check the uniwind skill) behind the bar.
- [ ] Step 4: PASS.

### Task 4: tab layouts

**Files:** Create `src/app/(app)/(tabs)/_layout.ios.tsx` (today's file + `minimizeBehavior="onScrollDown"`, every
`Label hidden`, drop the Android-only `labelVisibilityMode`); Modify `src/app/(app)/(tabs)/_layout.tsx` →
`<Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>` with five
`Tabs.Screen name=… options={{ title: t('tabs.…') }}`.

- [ ] Step 1: `pnpm typecheck` (or `pnpm check`) passes; no test (routing config, covered on device in Task 6).

### Task 5: tab screens report scroll and keep clearance

**Files:** Modify `src/components/collapsing-scroll-view.tsx`, `src/screens/now/index.tsx`,
`src/screens/wappi/workspace.tsx`; Test `src/components/collapsing-scroll-view.test.tsx`.

- [ ] Step 1: test: firing `scroll` with offsets 100 then 140 on the ScrollView sets `useTabBarStore` `collapsed` true.
- [ ] Step 2: FAIL. Step 3: `onScroll` calls `useTabBarStore.getState().scrolled(y)`; append
      `<View style={{ height: inset }} />` after children (inset from `useTabBarInset`). Now screen's main ScrollView:
      `scrollEventThrottle={16}`, same report and spacer. Wappi composer row: `style={{ paddingBottom: inset }}`.
- [ ] Step 4: PASS; `pnpm exec jest src/screens/now src/screens/wappi` still PASS.

### Task 6: docs and device check

- [ ] Update `docs/design-system.md` (Safe areas line 195; Headers and tab bar; checklist line 402),
      `docs/architecture.md` line 17, `.claude/skills/wattprint-base/SKILL.md` row 28, `README.md` line 217 if stale.
- [ ] `pnpm format:check && pnpm check` → green.
- [ ] Device (phone `3C081JEKB17021`, else emulator `Medium_Phone_API_37.0`): `npx expo start --dev-client`, open each
      tab, scroll down/up on Tiền điện, switch tab while collapsed, open Wappi keyboard, dark theme; screenshots;
      logcat has no `E` lines.
