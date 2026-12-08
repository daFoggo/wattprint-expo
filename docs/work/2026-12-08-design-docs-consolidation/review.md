# Review: design docs consolidation and Wappi tab size

Lane M. Spec: [spec.md](spec.md). Budget: R1 full (Opus) and up to two scoped rounds; all three used.
Base: `ac3fd317def8b12c2117d002658d8096a3a37453`, packaged since the floating tab bar R2 snapshot
`eb57abf28646b4e8934e94b57c44b76bdcdbdfcd` (that change is still uncommitted). R1 snapshot
`027ccb5da3503bf35ee85ae42cd4a863f1ff028f`, R2 snapshot `f8be5a0`, R3 snapshot `991ff5c`. The folder now lives in
this repo (`docs/design-system/`), moved there after R2 at the user's request.

## Live check (Browser pane, design-system server on 11121)

| Item | Result |
| --- | --- |
| Gallery tab bar, Wappi avatar 40 px beside 24 px glyphs | PASS |
| Gallery Screen anatomy, capsule 296 × 52 inside the frame, 84 band label clear of it | PASS (after R1 fix 3) |
| Mock screens, 22 frames, 5 Wappi tab images, 0 broken images | PASS |
| Mock light (Wappi tab selected) and dark (Đang dùng, Thống kê) | PASS |
| Android emulator, 40 dp Wappi tab | PASS (earlier in the session) |
| iOS NativeTabs | NOT RUN: Windows machine |

## R1 (full): must 0, should 1, minor 2

1. Should: README Structure tree still listed the deleted docs/design-system/ folder. Fixed: line removed.
2. Minor: DESIGN.md Devices line said the tab bar leaves 20 px for the gesture bar; CSS uses 24. Fixed.
3. Minor: gallery anatomy capsule labelled 52 was drawn 44 tall. Fixed to 52; the band label then touched the
   capsule, so its top padding went and its line height is 16.

Guard test (not a finding): docs-links failed on backticked out-of-repo paths in `docs/design-system.md`, this spec
and the floating tab bar review. Fixed by writing those paths as plain text.

## R2 (scoped): ship

All three addressed. Its out-of-scope note (the component comment did not say DESIGN.md lives in the parent
folder) was fixed too.

## Not run

- `npx -p @google/design.md designmd lint DESIGN.md`: downloads a package.
- Design hook (impeccable) findings in components.css and gallery.html predate this change; left as they are,
  since the user ruled impeccable out for the mobile redesign.

## R3 (scoped): ship

The user corrected the location after R2: the folder moved from the parent project folder into this repo. Path fixes
for docs-links in DESIGN.md and research/, an ESLint ignore for the mock's browser scripts, the README Structure
line, a real link from `docs/design-system.md`, and pointers in the floating tab bar records. R3 found nothing at
the old location and no breakage. The pages were rechecked in the Browser pane from the new folder (22 frames,
5 + 3 Wappi tab images, 0 broken).

Final verify: `pnpm format:check && pnpm check` passed, 88 suites, 805 tests, 39 s.

Nothing committed.
