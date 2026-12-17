---
paths:
  - 'src/lib/auth/**'
  - 'src/lib/storage.ts'
  - 'src/stores/auth-store.ts'
  - 'src/features/auth/**'
  - 'src/features/profile/guest.ts'
  - 'src/features/profile/__tests__/guest.test.ts'
  - 'src/env.ts'
---

# Auth, storage, env: rules an agent must not miss

Source of truth: docs/client-state.md and docs/data-fetching.md. These paths are lane L (riskyPaths).

- Tokens live in SecureStore only, never MMKV or a store that persists. `react-native-mmkv` is imported only in `src/lib/storage.ts`.
- Logout clears the SecureStore refresh token, the cached JWT, the query cache and user-scoped stores (`auth-store`, `push-prompt-store`, `copilot-thread-store`, `settled-actions-store`) together; on Android, sign-out deletes the FCM device token (`wattprint.fcm-token`) first (5 s timeout per step, falling back to `unregisterForNotificationsAsync()` on failure or session expiry; a revoke that fails is flagged in `wattprint.fcm-revoke` and retried at launch, on foreground and before the next registration) and clears the tray. Device-scoped MMKV preferences (`theme`, `language`, `watchPushPrompt`) stay (client-state.md, logout section).
- `EXPO_PUBLIC_*` is read by static `process.env.EXPO_PUBLIC_X` in `src/env.ts` and is inlined in the bundle: never a secret.
- The refresh token rotates: when a save fails, keep the new token in memory, use it instead of the spent one on disk and write it again later (see `service.test.ts`).
- Auth is Keycloak OIDC through expo-auth-session; the credentials and `eas` are the user's, never the agent's.
