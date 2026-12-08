# Spec: floating tab bar (iOS 26 style, iOS and Android)
Intent: docs/work/2026-12-08-floating-tab-bar/intent.md. Status: approved (owner delegated the calls). Record: none

## Research summary

- iOS 26 tab bar: a floating capsule. With `tabBarMinimizeBehavior(.onScrollDown)` it shrinks to the selected tab while
  the content scrolls down and grows back on scroll up; tapping the small bar expands it
  ([WWDC25 284](https://developer.apple.com/videos/play/wwdc2025/284/),
  [SwiftUI doc](https://developer.apple.com/documentation/swiftui/view/tabbarminimizebehavior(_:))).
- Expo SDK 58 `NativeTabs` passes `minimizeBehavior` (`automatic | never | onScrollDown | onScrollUp`, iOS 26+) to
  react-native-screens (verified: `node_modules/expo-router/build/native-tabs/types.d.ts` line 497,
  `node_modules/expo-router/build/native-tabs/NativeTabsView.ios.js` line 87). A hidden `Label` still names the tab for VoiceOver and TalkBack
  (verified: `node_modules/expo-router/build/native-tabs/common/elements.d.ts` line 13).
- Android has no system floating tab bar. Material 3 Expressive offers `HorizontalFloatingToolbar` with an exit-on-scroll
  behaviour ([Android doc](https://developer.android.com/reference/kotlin/androidx/compose/material3/HorizontalFloatingToolbar.composable)),
  reachable through `@expo/ui` (not installed) and driven by Compose nested scroll, which a React Native `ScrollView` does
  not feed.
- expo-router ships the JS bottom tabs (`expo-router` `Tabs`, vendored React Navigation) with a `tabBar` render prop
  (verified: `node_modules/expo-router/build/layouts/Tabs.d.ts`), and route files take platform extensions
  (`platformRoutes` defaults to true, verified: `node_modules/expo-router/build/getRoutesCore.js` line 510).

## Requirements

1. iOS: `src/app/(app)/(tabs)/_layout.ios.tsx` keeps `NativeTabs` with the five triggers, icons and theme of today, adds
   `minimizeBehavior="onScrollDown"` and hides every label (`<NativeTabs.Trigger.Label hidden>`), so the bar is icon only.
2. Android (and the web fallback): `src/app/(app)/(tabs)/_layout.tsx` uses expo-router `Tabs` with `headerShown: false`
   and `tabBar` rendering `FloatingTabBar`. Same routes and order: index, money, wappi, stats, devices.
3. `FloatingTabBar` look, from the v2 mock (`docs/design-system/DESIGN.md`):
   - a capsule 296 dp wide (never wider than the screen minus 32 dp), 52 dp tall, `bg-card`, `rounded-full`, padding
     6 dp vertical and 4 dp horizontal, no border, no shadow;
   - five equal cells; icon 24 dp in `foreground` (Material symbols `bolt`, `receipt_long`, `bar_chart`, `power`;
     Wappi keeps `assets/images/wappi-idle.png` at 24 dp);
   - the selected cell draws a `bg-muted` capsule 40 dp tall, `rounded-full`;
   - centred, bottom edge at `max(safe-area bottom, 16)` dp;
   - `background` behind the bar: solid from the screen bottom to about the capsule top (`from-70%`), fading to transparent 24 dp above the bar, so a `bg-card` card under the capsule never hides its edge.
4. Touch and accessibility: each cell is at least 48 × 48 dp, `accessibilityRole="tab"`, `accessibilityLabel` from the
   existing `tabs.*` keys, `accessibilityState.selected`; the capsule has `accessibilityRole="tablist"`.
5. Press: a tab press emits `tabPress`; when the route is not focused and the event is not prevented it navigates to
   it (the React Navigation contract). Long press emits `tabLongPress`.
6. Collapse, driven by `src/stores/tab-bar-store.ts` (not persisted):
   - the first offset after a reset is only recorded;
   - offset ≤ 24 dp → expanded;
   - moved down more than 12 dp since the last recorded offset → collapsed; up more than 12 dp → expanded; a
     smaller move changes nothing and keeps the last recorded offset, so small moves add up;
   - changing tab expands and resets the recorded offset.
7. Collapsed bar: only the selected cell remains, in a 52 dp capsule at 20 dp from the left edge; tapping it expands
   the bar. The change animates with a Reanimated layout transition (220 ms) and fades for the cells; reduced motion
   jumps to the end (`ReduceMotion.System`).
8. Keyboard: the bar is not rendered while the keyboard is shown.
9. Content clearance: `useTabBarInset()` returns the space to keep free at the bottom of a tab screen: bar bottom
   + 52 + 16 dp on Android, 0 while the keyboard is shown, and 0 on iOS (`Platform.OS`; the native bar insets content).
   `CollapsingScrollView` and the Now screen add it as a spacer after their content; the Wappi composer adds it as
   bottom padding.
10. Scroll reporting: `CollapsingScrollView` and the Now screen's main `ScrollView` report their offset to the store.
    Wappi does not (the chat keeps the bar expanded).
11. Docs: `docs/design-system.md` (Safe areas; Headers and tab bar; checklist), `docs/architecture.md` (tabs line),
    `.claude/skills/wattprint-base/SKILL.md` (tab bar row) describe the new split.

## Design

- Platform split by route file: `_layout.ios.tsx` (native) and `_layout.tsx` (JS tabs).
- `src/components/floating-tab-bar.tsx` takes `BottomTabBarProps` (`state`, `descriptors`, `navigation`) plus nothing else;
  tab icons come from a local map keyed by route name. Reads `collapsed` and `expand` from the store, safe-area insets,
  and `useKeyboardVisible`.
- `src/stores/tab-bar-store.ts`: Zustand, `{ collapsed, lastY, scrolled(y), expand() }`; the pure step
  `nextScroll(state, y)` is exported for tests.
- `src/hooks/use-keyboard-visible.ts`: `Keyboard` show/hide listeners (`keyboardDidShow`/`keyboardDidHide`).
- `src/hooks/use-tab-bar-inset.ts` (one file with a `Platform.OS` check, so Jest covers both branches).
- Styling with Uniwind classes and tokens only; numbers that depend on insets go in `style`.
- Follows `.claude/rules/ui.md` (48 dp, labels, tokens, `withUniwind`), `.claude/rules/state.md` (one store per concern,
  one value per selector), `docs/design-system.md` section 7 (Motion).

## Approaches considered

1. `NativeTabs` everywhere plus `minimizeBehavior`: one prop, but Android keeps the docked Material bar. Rejected: the
   owner asked for a floating bar on Android.
2. **Chosen.** Native on iOS, JS tabs with a custom floating bar on Android: iOS keeps Liquid Glass and the system
   minimise for free; Android gets the mock's flat capsule with no new dependency.
3. `@expo/ui` `HorizontalFloatingToolbar`: new native module and rebuild, and its scroll behaviour cannot see an RN
   `ScrollView`; `.claude/rules/ui.md` also keeps `@expo/ui` out where our own parts do the job. Rejected.
4. One custom bar on both platforms: loses the iOS 26 system bar and its behaviour, more code to own. Rejected.
5. `expo-router/ui` headless tabs: works, but leaves tab press events and back behaviour to us. Rejected for 2.

## Areas of concern

- iOS cannot be run here (Windows, no simulator): requirement 1 rests on the typed prop and is NOT RUN on device.
- `docs/design-system.md` states "the tab bar stays a real NativeTabs"; this change replaces that rule on Android.
- Jest's `jest-expo` preset resolves `.ios` files; Android-only modules are tested by importing them directly.
- The layout transition moves the capsule from centred to left; Reanimated layout animations on Android with the new
  architecture need a check on the device.
- Keyboard listeners use `keyboardDidShow`; on Android `keyboardWillShow` does not fire.

## Open questions carried forward
- Owner to check the iOS bar on a device running iOS 26.
