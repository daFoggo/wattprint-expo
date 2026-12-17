# 2026-12-16 debt paydown (lane M, 2026-12-17)

Pay down the five 2026-12-16 items recorded in `docs/debt.md` and verify the app on the physical Pixel 8a.

1. **In-sheet device alert setup (owner request)**
   - On `src/screens/devices/device-detail-screen.tsx`, tapping the device alerts row always opens
     `DeviceAlertOptions` (`src/screens/devices/components/device-alert-options.tsx`), never navigating to
     `/add-watch`.
   - For a live device (`home.detail !== 'daily' && device.on !== null`), the sheet keeps the `device_on` / `device_off`
     switches and lists the three threshold watches (`device_run_min`, `device_power_w`, `device_kwh_today`). Selecting
     one transitions inside the sheet to the threshold stepper, history bar chart, hit preview, and `"Until"` end-date
     picker, with a back button (`leadingIcon="back"` on `BottomSheetHeader`) and confirm save action.
   - For a daily device (`home.detail === 'daily' || device.on === null`), the sheet opens straight on the
     `device_kwh_today` configurator with a close icon and no on/off switches.
   - Dismissing or stepping back is blocked while `addWatch.isPending`; save errors display inline via `Banner`.
2. **Notification switch flicker on rapid multi-tap failures**
   - `src/features/notifications/hooks/use-update-notification-preference.ts` tracks a per-`QueryClient` confirmed
     server baseline in a `WeakMap` and checks pending mutations per field (`pendingFor(field)`). A failed tap skips
     rollback when a later queued tap owns the same field (avoiding a one-frame flip), and consecutive failures on one
     field roll back to the last confirmed server value rather than an unconfirmed optimistic cache write.
3. **Add-watch reuses warm stats week power cache**
   - `powerRangesQuery` (`src/features/energy/queries.ts`) seeds `energyKeys.power(homeId, range)` for each fetched
     range so `AddWatchProvider` (`src/screens/alerts/components/add-watch-provider.tsx`) reads the warm `'week'`
     cache entry through `powerSeriesQuery(homeId, 'week')`. Warm opens issue zero `/energy/series` requests; cold
     opens fetch only the `'week'` range.
4. **`HomeOptionPicker` sizes naturally to its options**
   - `src/features/household/components/home-option-picker.tsx` uses `FlatList` with `max-h-96 w-full` instead of a
     fixed `h-96` `FlashList` container (max 64 options). `docs/performance.md` is updated to match.
5. **Doc verification label**
   - `docs/client-state.md` adds `(verified: \`grep useShallow src\`)` to the `useShallow` claim.
6. **Smooth `BottomSheet` height-change animation (owner follow-up request)**
   - `src/components/ui/actionsheet/index.tsx` configures `SheetPanel` with Reanimated `SlideInDown` (280 ms),
     `SlideOutDown` (220 ms), and `LinearTransition` (220 ms) using `Easing.bezier(0.32, 0.72, 0, 1)` and
     `ReduceMotion.System`, and applies `ReduceMotion.System` to backdrop `FadeIn`/`FadeOut`, so all `BottomSheet` and
     `Actionsheet` callers animate height transitions automatically without duplicating per-sheet animation logic.
   - `jest.setup.ts` adds `Easing.bezier`, `actionsheet.test.tsx` asserts the animation props, and `README.md` /
     `docs/design-system.md` record the deviation and motion behaviour.

## Areas of concern

- **`WeakMap` baseline lifecycle:** verify interleaved failures/successes across both same-field and different-field
  patches in `use-update-notification-preference.ts` clean up `baselines` accurately without stale state.
- **`DeviceAlertOptions` state transitions:** verify daily vs live entry states, `adjusted` reset when `billPending`
  resolves and switches unit from `'kwh'` to `'vnd'`, and pending-save guards against `onClose` / `stepBack`.
- **Cache seeding:** verify `powerRangesQuery` handles cold opens, warm cache, aborted fetches, and does not issue all
  four range fetches or duplicate `initialData` wiring in `AddWatchProvider`.
- **`FlatList` sizing inside `ActionsheetContent`:** verify `max-h-96` shrinks cleanly for few options and scrolls for
  64 provinces on Android.
- **Reanimated `LinearTransition` on `SheetPanel` (Android Fabric):** verify step-resize transitions alongside
  `SlideInDown`/`SlideOutDown`, `ActionsheetScrollView`, and `FlatList`, ensure `Easing.bezier` works in both runtime
  and `jest.setup.ts`, and confirm the vendored deviation is recorded in `README.md`.

Out of scope: the 2026-12-11 UI polish debt item (`docs/debt.md`), `/add-watch` modal route used by the Alerts tab,
backend changes.
