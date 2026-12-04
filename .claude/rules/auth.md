---
paths:
  - 'src/lib/auth-*.ts'
  - 'src/lib/session.ts'
  - 'src/lib/storage.ts'
  - 'src/lib/legacy-auth-storage.ts'
  - 'src/stores/auth-store.ts'
  - 'src/features/auth/**'
  - 'src/env.ts'
---

# Auth, storage, env: rules an agent must not miss

Source of truth: docs/client-state.md and docs/data-fetching.md. These paths are lane L (riskyPaths).

- Tokens live in SecureStore only, never MMKV or a store that persists. `react-native-mmkv` is imported only in `src/lib/storage.ts`.
- Logout clears the SecureStore refresh token, the cached JWT, the query cache and user-scoped stores together; device-scoped MMKV preferences stay (client-state.md, logout section).
- `EXPO_PUBLIC_*` is read by static `process.env.EXPO_PUBLIC_X` in `src/env.ts` and is inlined in the bundle: never a secret.
- The refresh token rotates: when a save fails, keep the new token in memory, use it instead of the spent one on disk and write it again later (see `auth-service.test.ts`).
- Auth is Keycloak OIDC through expo-auth-session; the credentials and `eas` are the user's, never the agent's.
