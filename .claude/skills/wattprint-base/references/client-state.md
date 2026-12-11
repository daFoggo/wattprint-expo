# Client state digest

Use when state is needed beyond one component, or a store, persistence, logout or secret storage is involved. Full rules:
[docs/client-state.md](../../../../docs/client-state.md).

## Decision matrix (first row that fits)

| State is                                                   | Home                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend data                                               | TanStack Query cache; never copied into a store                                                                                                         |
| Which item or filter a screen shows (deep-linkable)        | Route params (strings; parse at the screen edge)                                                                                                        |
| Draft or toggle for one component tree                     | `useState` / `useReducer`; TanStack Form for form fields; shared by two tabs: a lifted provider (`DeviceStatesProvider`, mounted above the tabs layout) |
| Preference that survives restarts, read by screens         | Zustand + MMKV in `src/stores/<name>-store.ts`                                                                                                          |
| Secret or device token (refresh token, API key, FCM token) | `expo-secure-store`, small values only; never MMKV                                                                                                      |

## Store recipe

Model: `src/stores/preferences-store.ts`. Curried `create<State>()(persist(...))`; `name`, `storage: createJSONStorage(() => zustandStorage)`,
`version`, `partialize`; actions are verbs and change client state only. One store per concern. A module-level store is correct here
(no SSR). Read one primitive per selector; an object selector needs `useShallow` from `zustand/react/shallow`. Outside React use
`useXStore.getState()`. Only `src/lib/storage.ts` imports `react-native-mmkv`.

## Persist traps

- Changed the persisted shape: bump `version`. Same version, new shape: old data is shallow-merged silently.
- Bumped `version` without `migrate`: stored state is dropped and a `console.error` shows up as an `E ReactNativeJS` line.
- `migrate` runs only on a version change; validate stored data in `merge`.
- Session and push device: refresh token (`wattprint.refresh-token`, written only by `src/lib/auth-service.ts`), guest flag (`wattprint.refresh-token-guest`) and Android FCM token (`wattprint.fcm-token`, `src/lib/session.ts`) live in SecureStore; access token in memory; status in `src/stores/auth-store.ts`; watch push prompt flag in `src/stores/push-prompt-store.ts`. Never persist the JWT or user-scoped session stores.
- A user-scoped store (`src/stores/auth-store.ts`, `src/stores/push-prompt-store.ts`) exposes `reset()` (or `setSignedOut`); logout resets it, clears its storage key and calls `queryClient.clear()`. On Android, `signOutAndClear` first deletes the FCM device registration (5 s cap per step, aborting any queued `PUT`; falls back to `unregisterForNotificationsAsync()` on failure or session expiry, flagged in `wattprint.fcm-revoke` and retried until it succeeds) and clears the tray. Device-scoped state (`src/stores/preferences-store.ts`: `theme`, `language`, `watchPushPrompt`) stays.

## Tests

Reset both `storage.clearAll()` and `setState(initial)` in `beforeEach`; assert the persisted `{ state, version }` envelope; RNTL 14 is async.
After a persisted shape change, force-stop and relaunch on the phone and read logcat.
