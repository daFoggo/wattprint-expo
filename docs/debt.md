# Debt

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.

## 2026-12-17 Unused `deviceId` param on `/add-watch`

Moving device alert setup into `DeviceAlertOptions` left `deviceId` unused in `src/app/(app)/add-watch.tsx`,
`src/screens/alerts/add-watch-screen.tsx`, and `src/screens/alerts/components/add-watch-provider.tsx` (the only
remaining caller is `alerts-screen.tsx` with no params). Remove the dead `deviceId` path when `/add-watch` is next
touched.
