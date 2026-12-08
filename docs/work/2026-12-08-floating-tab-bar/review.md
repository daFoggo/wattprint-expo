# Review: floating tab bar

Base: `ac3fd317def8b12c2117d002658d8096a3a37453` (HEAD `e2a73ff`, clean apart from the untracked
docs/work/2026-12-08-design-system-rebuild/, not part of this change and deleted since).
Budget: R1 full (Opus) and up to two scoped rounds.

## Live check (instead of the verifier, per the owner's CLAUDE.md: checked by hand)

Android emulator `Medium_Phone_API_37.0`, dev build, Metro on 11094, demo home REFIT House 2.

| Check | Result |
| --- | --- |
| Capsule 296 x 52, icons only, selected on a muted capsule (Now, Money, Stats, Wappi, Devices) | PASS |
| Content clears the bar (Now, Devices, Wappi dock above the bar) | PASS |
| Stats: scroll down collapses to the selected tab at the left; scroll up expands | PASS (light and dark) |
| Tap on the collapsed capsule expands it | PASS |
| Keyboard up on Wappi: bar hidden, composer sits on the keyboard with no gap | PASS |
| Hardware Back to the first tab | FAIL, then fixed (below) |
| Dark mode: capsule over a `bg-card` card | FAIL, then fixed (below) |
| `adb logcat -d ReactNativeJS:V *:S` | 0 `E` lines |
| iOS (`_layout.ios.tsx`, NativeTabs `minimizeBehavior`) | NOT RUN: no macOS or iOS device on this machine |

Fixes found by the live check:

1. Back to a tab drew a square `bg-muted` cell. The unselected cell has only layout props, so Fabric flattens it; when
   it gains `bg-muted` through a Back navigation the new native view lost `borderRadius`. Fix: `collapsable={false}`
   on the cell. Native-only, no jest reproduction; rechecked on the emulator (Money, Back, Wappi, Back: all round).
2. In dark mode the capsule (`bg-card`) sat on a card of the same colour behind a half-transparent fade, so its edge
   disappeared. Fix: the fade is solid up to about the capsule top (`from-70%`) and fades 24 dp above; rechecked in
   both themes. Spec requirement 3 and `docs/design-system.md` updated.

Verify: `pnpm format:check && pnpm check`: exit 0, 88 suites, 797 tests, 54 s.

## R1 (full)

Package: `review-package.mjs ac3fd317def8b12c2117d002658d8096a3a37453`, Snapshot:
`cdac477ec05be6e3b196d654bce488ce42c9475d`.

Verdict: fix 1, 2. Counts: must=1 should=1 minor=1.

1. Must: tab touch targets 40 dp (capsule 52 dp with `py-1.5`; collapsed `p-1.5`). Fixed: no vertical padding, the
   pill keeps 40 dp (`w-10` and a centred cell when collapsed). Test first: `tabs fill the 52 dp capsule height,
   expanded and collapsed` (failed, then passed). Look unchanged on the emulator.
2. Should: Wappi non-workspace states (NoHome, error, offline, loading) had no bottom clearance. Fixed: the screen
   pads `useTabBarInset()` outside the workspace. Test first: `keeps the no-home state clear of the floating tab bar`.
3. Minor: the scroll-report test read store state from the test before. Fixed: `beforeEach` resets the store, and the
   test now asserts the first offset does not collapse.

Not judged by the reviewer, no change: the bar stays collapsed after a detail screen and Back (only a tab change
expands it). The spec is silent and iOS 26 does the same.

Also in this round: `.prettierignore` gains `.impeccable` (the design hook's cache made `format:check` fail; git
already excludes it locally).

## R2 (scoped)

Package: `--since cdac477ec05be6e3b196d654bce488ce42c9475d`, Snapshot: `eb57abf28646b4e8934e94b57c44b76bdcdbdfcd`.

Verdict: ship. Counts: must=0 should=0 minor=0. All three R1 findings addressed; nothing new in the fix.
Width check the reviewer left open: 296 - 8 = 288 dp over five tabs is 57.6 dp each; on a 360 dp screen the
capsule is capped at 328 dp, 64 dp each. No R3 needed.

## Minor pass

R1's only Minor (store reset in the scroll-report test) was fixed with the round-1 fixes. None left; no debt added.

Final verify: `pnpm format:check && pnpm check`: exit 0, 88 suites, 800 tests, 52 s. Nothing committed.
