# Review — 2026-12-17 Debt Paydown & Smooth Sheet Resize

- **Lane:** M (1 full R1 + up to 2 scoped follow-ups)
- **Repo:** `wattprint-expo`
- **Base (`<base>`):** `4bcd76cef69615d7dbc48f148910ef8d1cddf59d`
- **Spec:** [spec.md](spec.md)

## R1 (full, Claude `ctx_eb33947d55c6` / `task_7f3dba838951`)

- **R1 Snapshot:** `0b33aa09c4189d83896b9a08edb352a613abe73c`

```text
What this change does: It moves the whole device alert setup into the bottom sheet. The row never goes to `/add-watch` now. It also pays down four other debt items: the switch flicker on failed rapid taps, the add-watch power cache, the option picker height and a doc label. It adds slide and height animation to every `Actionsheet`.

I ran `tsc --noEmit` and it came back clean. I read the baseline logic in `use-update-notification-preference.ts` step by step. It holds for the cases below, and I found no bug:
- three taps on one field where the first fails;
- two failures on one field;
- a success followed by a failure.

**Should fix**

1. `src/screens/alerts/components/add-watch-provider.tsx:133-138` and `src/features/energy/queries.ts:69-74`: two mechanisms do one job.
   - `powerRangesQuery` already writes each range into `energyKeys.power(homeId, range)`. The week entry is therefore already in the cache when add-watch opens. `initialData` is ignored whenever that entry exists.
   - It only matters if the seeded entry was garbage-collected while the `powerRanges` entry survived. Nothing here persists the cache, and both entries are created at the same moment, so that case is unlikely.
   - The `getQueryState` read runs on every render and adds a `useQueryClient` call.
   - The warm-cache test would still pass with seeding alone.
   - Fix: drop `initialData`, `initialDataUpdatedAt`, `useQueryClient` and the `PowerRanges` import in the provider. Keep the seeding.
   - If shipped, it is harmless, but two places have to stay in sync for one behavior.

2. The `wattprint-base` skill was not updated. `REVIEW.md` makes a rule or doc changed out of step with that skill a Should fix.
   - The change adds the `BottomSheetHeader leadingIcon="back"` API and Actionsheet motion (`SlideInDown`, `LinearTransition`).
   - It also adds the in-sheet device alert flow and a rule that `HomeOptionPicker` uses `FlatList`.
   - `docs/components.md`, `docs/design-system.md`, `docs/performance.md` and `README.md` are updated.
   - The skill's `references/` and `evals` mention `BottomSheet` only in the alpha-components rule. Whether a skill edit is needed depends on whether it should carry the new API (not checked).
   - Fix: add the one-line `BottomSheetHeader`/motion note to the skill, or write in the spec why it is not needed.

**Minor**

3. `add-watch-provider.tsx:93-119`, `src/app/(app)/add-watch.tsx:7-8` and `add-watch-screen.tsx:98-103`: the `deviceId` route param and prop are now dead.
   - Their only caller was `device-detail-screen.tsx`. That now opens the sheet, and `alerts-screen.tsx` pushes `/add-watch` with no params.
   - The spec marks the `/add-watch` route out of scope. Delete the param path in a later pass, or record it as a debt item.

4. `src/components/shared/__tests__/bottom-sheet.test.tsx`: the `leadingIcon="back"` check only asserts that the serialized tree differs between `close` and `back`.
   - Any change to the tree, such as a different label or class, would also pass.
   - Assert the chevron instead, for example by its testID or the icon component.

5. `src/components/ui/actionsheet/__tests__/actionsheet.test.tsx:23-25`: the test checks that `entering`, `exiting` and `layout` are defined, not what they are. The jest mock returns `chain` for every animation. The test cannot catch a wrong duration, easing or missing `reduceMotion`.

Total of 3 Minor findings, under the cap of 5.

Verdict: fix 1, 2

Declined to judge:
- Whether `LinearTransition` on `SheetPanel` looks right alongside `SlideInDown` and the drag transform on Android Fabric. The spec lists this as a device check, and it cannot be judged from code.
- The `/add-watch` modal route and the 2026-12-11 UI polish debt. Both are out of scope in the spec.

Not checked:
- No device or emulator run: the `LinearTransition` and `SlideInDown` interaction, the `FlatList` with `max-h-96` and 64 options, and the sheet step transitions.
- Whether the full jest suite passes. I only ran `tsc`.
- Whether `contentContainerClassName` and `className` on `FlatList` are honored by the installed Uniwind. It looks supported, but I did not read the typings.
- The TanStack ordering assumption: `onMutate` runs when a mutation is queued behind its scope, not when it starts. The tests depend on it.

Counts: must=0 should=2 minor=3
```

### Rulings on R1

- **Ruling — Should #1 (`add-watch-provider.tsx` redundant `initialData`):** Accepted. Removed `initialData`, `initialDataUpdatedAt`, `useQueryClient`, `energyKeys`, and `PowerRanges` from `src/screens/alerts/components/add-watch-provider.tsx`, kept `powerRangesQuery` cache seeding in `src/features/energy/queries.ts` (made `PowerRanges` module-private), and updated the warm-cache test in `src/screens/alerts/__tests__/add-watch-screen.test.tsx` to invoke `client.query(powerRangesQuery(home.id))` directly.
- **Ruling — Should #2 (`wattprint-base` skill out of step):** Accepted. Updated `.claude/skills/wattprint-base/SKILL.md`, `references/components.md`, and `references/design-system.md` with the concise `BottomSheetHeader` (`leadingIcon="back"`, `onClose`) and `ActionsheetContent` (`SlideInDown`/`SlideOutDown` + `LinearTransition`, `ReduceMotion.System`) notes.
- **Ruling — Minor #3 (dead `deviceId` param on `/add-watch`) — Deferred to `docs/debt.md`:** `/add-watch` modal cleanup is outside this change's scope (`spec.md`); recorded as a debt item in `docs/debt.md` during the post-loop Minor pass instead of touching `/add-watch` files now. Cost if deferred: three unused route/prop bindings sit in `add-watch*` until the `/add-watch` cleanup pass.
- **Ruling — Minors #4 and #5 (`bottom-sheet.test.tsx` & `actionsheet.test.tsx`):** Scheduled for the post-R2 Minor pass.

## R2 (scoped, Claude `ctx_60b61501150e` / `task_3f2534861336`)

- **R2 Snapshot:** `1636b933a8e130a8064e1e716448ef819e124a46`

```text
What this change does: It removes the second cache path in `AddWatchProvider`, so `powerRangesQuery` is the only code that seeds the week power entry. It also adds the missing `wattprint-base` skill notes for `BottomSheetHeader` `leadingIcon="back"` and `ActionsheetContent` motion.

## Open findings

1. **Should #1 (two mechanisms for one job): ADDRESSED.**
   - `src/screens/alerts/components/add-watch-provider.tsx:121-125`: `power` is now `useQuery({ ...powerSeriesQuery(homeId, 'week'), enabled })`. `initialData`, `initialDataUpdatedAt`, `useQueryClient` and the `PowerRanges` import are gone from the provider.
   - `src/features/energy/queries.ts:69-74`: `powerRangesQuery` is the only seeder. It writes `energyKeys.power(homeId, range)` for each range, guarded by `!signal.aborted`.
   - `src/features/energy/queries.ts:55`: `PowerRanges` is no longer exported. A grep of `src` shows no other importer.
   - The test now builds the warm cache through the real query (`add-watch-screen.test.tsx:168`, `client.query(powerRangesQuery(home.id))`). It calls `request.mockClear()` first, so the zero-request claim is tested. The mock's `max_points=168` matches `POWER_RANGES.week.maxPoints` in `src/features/energy/expected.ts:8`.
   - Seeding is covered by `src/features/energy/__tests__/api.statistics.test.ts:198`.

2. **Should #2 (`wattprint-base` skill out of step): ADDRESSED.**
   - `.claude/skills/wattprint-base/references/components.md:19` adds the `BottomSheetHeader` `leadingIcon="back"` and `onClose` override API, plus the central `ActionsheetContent` resize animation.
   - `.claude/skills/wattprint-base/references/design-system.md:24` and `.claude/skills/wattprint-base/SKILL.md:33` add the `SlideInDown`/`SlideOutDown`/`LinearTransition` and `ReduceMotion.System` notes.
   - These match `docs/components.md:251`, `docs/design-system.md:297,377,408` and `README.md:204`.

## New breakage inside the fix diff

None found. The `docs/components.md` and `docs/design-system.md` statements the skill cites exist at the lines above. The `PowerRanges` export removal has no other consumer.

## Outside scope

None.

Verdict: ship
Declined to judge: none.
Not checked: I ran no tests or lint (read-only review), and nothing was run on a device.
Counts: must=0 should=0 minor=0
```

## Post-loop Minor Pass

- **Minor #3 (dead `deviceId` param on `/add-watch`):** Recorded in `docs/debt.md` (`2026-12-17 Unused deviceId param on /add-watch`).
- **Minor #4 (`bottom-sheet.test.tsx` tree diff):** Updated `src/components/shared/__tests__/bottom-sheet.test.tsx` to assert the rendered `CloseIcon` (`M18 6L6 18`) vs `ChevronLeftIcon` (`M15 18L9 12L15 6`) SVG path strings explicitly on `close` and `back` renders instead of checking unspecific `JSON.stringify` tree inequality (`bottom-sheet.tsx` unchanged).
- **Minor #5 (`actionsheet.test.tsx` Reanimated mock check):** Added a scoped `react-native-reanimated` mock in `src/components/ui/actionsheet/__tests__/actionsheet.test.tsx` asserting `SlideInDown` (280 ms), `SlideOutDown` (220 ms), `LinearTransition` (220 ms) with `Easing.bezier(0.32, 0.72, 0, 1)`, and `FadeIn`/`FadeOut` (200 ms), each with `ReduceMotion.System`.

## Verification & Device Check

- **Post-sheet-animation check (`pnpm format:check && pnpm check`, prior to R1 fixes):** Passed (2m44s; Prettier clean, ESLint `--max-warnings 0` clean, `tsc --noEmit` clean, 219 suites / 1598 tests).
- **Post-R1-fix check (`pnpm format:check && pnpm check`, pre-R2):** Passed (2m46s; Prettier clean, ESLint `--max-warnings 0` clean, `tsc --noEmit` clean, 219 suites / 1598 tests).
- **Post-Minor targeted test & Prettier check:** `jest` on `bottom-sheet.test.tsx` and `actionsheet.test.tsx` passed (2 suites, 5 tests, 5.092 s); Prettier passed on all 4 edited files. Final full `pnpm format:check && pnpm check` runs immediately after updating this file.
- **`npx expo-doctor` (earlier session baseline):** 19/20 passed; 1 pre-existing check failed on patch versions of 5 SDK 58 packages (`expo`, `expo-notifications`, `expo-router`, `react-native-worklets`, `jest-expo`).
- **Physical Pixel 8a (`3C081JEKB17021`, Android Fabric, Metro on `localhost:11094`):**
  - Verified relaunch (`04c-relaunched.png`), `logcat -d ReactNativeJS:V *:S` 0 `E` lines after launch, `Dishwasher` detail (`04d-devices-tab.png`), `DeviceAlertOptions` root (`05b-device-root-settled.png`), `"Thiết bị chạy quá lâu"` threshold config (`06a-device-config.png`), `"Đến ngày"` picker (`05-device-ends.png`), and `<` back transition (`06-device-config-back.png`) with zero clipping or overlap.
  - Remaining checks (`<` back to root, dismiss, `HomeOptionPicker` billing day & provinces sizing/scroll, Settings Notifications switches, Alerts screen, post-Minor `logcat`, and subjective 60fps animation feel / Android "Remove animations") were not completed on device because Pixel 8a detached from ADB mid-pass.
