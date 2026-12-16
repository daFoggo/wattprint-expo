# Debt

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.

## 2026-12-16 Device alert setup should stay in a bottom sheet (owner request)

On the device page the alert sheet (`src/screens/devices/components/device-alert-options.tsx`) still sends "add
alert" to the `/add-watch` page, and `src/screens/devices/device-detail-screen.tsx` can push it directly. The owner
wants the whole device alert setup done in the bottom sheet, with no page change. Upgrade when the alert UI is redone.

## 2026-12-16 Left over from the final review

- The drawn switch flickers for one frame when one row is tapped three times and the first save fails; the final state
  is right (`src/features/notifications/hooks/use-update-notification-preference.ts`). Upgrade if seen on a device.
- Add-watch fetches its own week of power data (`src/screens/alerts/components/add-watch-provider.tsx`) although the
  stats cache holds it: reusing that cache costs three extra requests on a cold open. Upgrade if it shows as slow.
- The home option picker sheet has a fixed height, mostly empty with few options
  (`src/features/household/components/home-option-picker.tsx`): FlashList needs a bounded one.
- `docs/client-state.md` "Selectors and `useShallow`": the "no component uses it" claim lacks its `(verified: ...)`
  label. Add it at the next edit of that doc.
