# Intent: floating tab bar (iOS 26 style, iOS and Android)
Author: project owner. Status: accepted (owner delegated every call: "cứ tự nghiên cứu, đề xuất, làm, test, review").
Source: design-review conversation 2026-12-08 on the v2 mobile mock. Record: none

## Problem
The v2 mock (`docs/design-system/`) draws the tab bar as a compact floating capsule with icons only, like the
iOS 26 tab bar (Instagram on iOS). On iOS 26 that bar shrinks while the user scrolls down and grows back on scroll up.
The app today shows the stock bar on both platforms: on Android a Material bottom navigation stuck to the bottom edge,
with labels. Android has no system floating tab bar.

## Proposed outcome
- iOS: the system tab bar, icons only, minimising on scroll down (iOS 26+; older iOS keeps the classic bar).
- Android: a flat floating capsule matching the mock (no glass, no shadow) that collapses to the selected tab's
  capsule on scroll down and expands on scroll up or on tap.
- Content on every tab stays reachable above the floating bar.

## Affected users and systems
`wattprint-expo`: the tabs layout, the five tab screens (Đang dùng, Tiền điện, Wappi, Thống kê, Thiết bị), the shared
`CollapsingScrollView`.

## Constraints
- No new dependency (no native rebuild); everything comes from expo-router, Reanimated, expo-symbols and Uniwind
  already installed.
- Keep the emerald tokens, flat surfaces; shadows only on floating layers per the mock's DESIGN.md (the tab bar is flat).
- Accessibility: every tab keeps its name for TalkBack and VoiceOver.
- Out of scope: Wappi-specific behaviour beyond keeping the composer above the bar; a bottom accessory; web.

## Open questions
- iOS behaviour cannot be run on this Windows machine (no simulator); it rests on the documented
  `minimizeBehavior` prop. Owner can check on a device later.
