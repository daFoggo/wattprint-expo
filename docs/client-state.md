# Client state

Where each kind of state lives in this app and how to build a Zustand store. Written 2026-10-25 against
Zustand 5.0.16, react-native-mmkv 4.3.2 (with `react-native-nitro-modules` 0.37.1), `@tanstack/react-query` 5.104.5,
expo-router 58.0.26, expo-secure-store 58.0.2, React 19.3.0. Related: [architecture.md](architecture.md) (where store files go),
[data-fetching.md](data-fetching.md) (server data), [components.md](components.md) (context vs store for compound
components), [design-system.md](design-system.md) (the theme preference), [performance.md](performance.md).

Labels: **(verified: ...)** names the file, command or URL checked. **(opinion)** is our choice, not proven.
Persist behaviour below was read from the installed source (`node_modules/zustand/esm/middleware.mjs`) and types
(`node_modules/zustand/middleware/persist.d.ts`), not from memory.

## 1. The homes of state

Pick the first row that fits.

| State is...                                                       | Home                                 | In this repo                                                                  |
| ----------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| Data read from FastAPI or a mock query                           | TanStack Query cache                 | profile and device data (verified: `src/features/profile/queries.ts`, `src/features/devices/queries.ts`) |
| Which item or filter a screen shows, and must survive a deep link | Route params, `useLocalSearchParams` | route parameters read in `src/app` |
| Draft or toggle used by one component tree                        | `useState` / `useReducer`            | modal/sheet visibility and chat draft (verified: `src/screens/wappi/index.tsx`), or TanStack Form for form fields |
| App-wide transient state shared across screens                    | Non-persisted Zustand store          | auth status, push prompt, mock scenario (verified: `src/stores/auth-store.ts`, `src/stores/push-prompt-store.ts`, `src/stores/mock-scenario-store.ts`) |
| Client preference that must survive app restarts, read by several screens | Zustand + MMKV              | `src/stores/preferences-store.ts` (theme, language, `watchPushPrompt`)        |
| Secret or device token (refresh token, API key, FCM token)        | `expo-secure-store`                  | Keycloak refresh token, guest flag and Android FCM token (verified: `src/lib/auth-client.ts`, `src/lib/session.ts`) |

Notes:

- **Query data is not store state.** The cache is the cache; a store that mirrors a query goes stale and doubles
  memory (opinion; consistent with [data-fetching.md](data-fetching.md)).
- **Route params are strings** (or string arrays). Read the parameter in the route and pass it to the screen.
- **SecureStore** keeps values in Android `SharedPreferences` encrypted with the Keystore; Android data is not
  preserved on uninstall; `getItem`/`setItem` (sync) block the JS thread, `*Async` do not; Expo sets no size limit but
  some iOS releases rejected values above about 2048 bytes
  (verified: <https://docs.expo.dev/versions/latest/sdk/securestore/>). Use it for small secrets only.
- **MMKV is not a secure store.** `createMMKV` accepts an optional `encryptionKey` and we pass none
  (verified: `node_modules/react-native-mmkv/src/specs/MMKVFactory.nitro.ts`, `src/lib/storage.ts`). Never put tokens in
  a persisted store (opinion).

## 2. Where code lives

```
src/lib/storage.ts            MMKV instance (`storage`, id 'app-storage') and the Zustand `StateStorage` adapter
src/stores/<name>-store.ts    app-wide store, colocated <name>-store.test.ts
src/features/<name>/store.ts  store that only one feature uses (docs/architecture.md)
```

Boundaries (verified: `AGENTS.md`, `eslint.boundaries.js`): `stores` never imports `components`, `features`, `screens` or `app`;
a feature never imports another feature or `@/app`, so state two features share belongs in `src/stores` or is composed in
`src/screens`. A store file has no JSX and no UI imports. Components read the store through the hook.

`src/lib/storage.ts` is the only file that imports `react-native-mmkv` (verified: `grep react-native-mmkv src`); keep it that way
so tests mock one place.

## 3. Creating a store

Model: `src/stores/preferences-store.ts` (verified).

```ts
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SupportedLanguage } from '@/i18n';
import { zustandStorage } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  theme: ThemePreference;
  // undefined: follow the device language.
  language?: SupportedLanguage;
  watchPushPrompt?: number | 'answered';
  setTheme: (theme: ThemePreference) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setWatchPushPrompt: (choice: number | 'answered') => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setWatchPushPrompt: (watchPushPrompt) => set({ watchPushPrompt }),
    }),
    {
      name: 'preferences',
      version: 2,
      // Earlier shapes omit language or the watch permission choice.
      migrate: (persisted) => persisted as PreferencesState,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);
```

Conventions (opinion unless labelled):

- Curried `create<State>()(...)` for the TypeScript middleware typing; state and actions in one type; actions are verbs
  (`setTheme`), and they only change client state. Server writes are TanStack mutations
  ([data-fetching.md](data-fetching.md)).
- One store per concern, named `use<Name>Store` in `<name>-store.ts`. Do not build one global store.
- Keep the stored shape small and serialisable (no functions, no class instances, no `Date`).

### Selectors and `useShallow`

Read one primitive per call: `usePreferencesStore((s) => s.theme)` (verified: `_layout.tsx`, `use-nav-theme.ts`).
Selecting an object or array that is rebuilt on every call (`(s) => ({ a: s.a, b: s.b })`) returns a new reference each time,
so wrap it in `useShallow` from `zustand/react/shallow` (verified: exported by `node_modules/zustand/react/shallow.d.ts`,
signature `useShallow(selector)`). Do not subscribe to the whole store (`usePreferencesStore()`) in a component that
needs one field. No component in `src` uses `useShallow` today, because no selector builds an object.
Outside React (a module that runs before render), use `useXStore.getState()`, as `src/app/_layout.tsx` does to call
`Uniwind.setTheme(usePreferencesStore.getState().theme)` before the first render (verified).

## 4. Persistence

`persist` options, as typed in the installed Zustand 5.0.16 (verified: `zustand/middleware/persist.d.ts`):

| Option                 | Meaning in the installed source                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `name`                 | Unique storage key. Required.                                                                   |
| `storage`              | `createJSONStorage(() => zustandStorage)`; our adapter wraps MMKV (`getString`, `set`, `remove`) |
| `partialize`           | Choose the fields to save; default saves the whole state (actions are dropped by JSON)          |
| `version`              | Number, default `0`                                                                             |
| `migrate`              | Called with `(persistedState, storedVersion)` when the stored version differs                   |
| `merge`                | Combines stored and current state; default is a shallow merge                                   |
| `onRehydrateStorage`   | Callback before and after hydration; receives `(state, error)` afterwards                       |
| `skipHydration`        | Default `false`; if `true`, call `store.persist.rehydrate()` yourself                           |

Behaviour read from `zustand/esm/middleware.mjs`:

- **Same `version`, different shape:** nothing detects it; the default `merge` shallow-merges the old stored object into the
  new state silently (missing or stale keys, wrong types). This is why a shape change must bump `version`, and why reads
  need validation in `merge`.
- **Version mismatch without `migrate`:** the stored state is not used, the store keeps its initial state and
  `console.error("State loaded from storage couldn't be migrated since no migrate function was provided")` is logged.
  That is a `console.error`, so it shows as an `E ReactNativeJS` line in the device check
  ([AGENTS.md](../AGENTS.md) "Device verification").
- **With `migrate`:** the returned state is merged and written back immediately.
- **Corrupt JSON:** `JSON.parse` throws inside `createJSONStorage().getItem`; the hydration chain catches it and calls
  `onRehydrateStorage`'s inner callback with the error. The store stays at its initial state. Nothing else reports it.
- **Hydration is synchronous with a synchronous storage:** `hydrate()` runs the chain through `toThenable`, which only
  becomes async when `getItem` or `migrate` returns a `Promise`. MMKV reads are synchronous, so the persisted theme is
  in the store when the module finishes loading; this is why `_layout.tsx` can call `Uniwind.setTheme` before the first render
  (verified: `toThenable` and `hydrate` in `zustand/esm/middleware.mjs`; behaviour relied on by the root layout).

The official page recommends a custom storage that validates data (for example with Zod) because the default does no
runtime validation (verified: <https://zustand.docs.pmnd.rs/reference/middlewares/persist>).

**Current state of our store:** `preferences-store` is at `version: 2` with a `migrate` that keeps older shapes
(1 added the optional `language`, 2 added the optional `watchPushPrompt`; verified:
`src/stores/preferences-store.test.ts`). No `partialize` or `merge`: an unknown
stored `language` falls back to the device language (`src/i18n/index.ts` subscribes to the store), an unexpected `theme`
string would pass through to `Uniwind.setTheme`. That is acceptable for these two small preferences (opinion).
A new persisted store should start with:

```ts
{
  name: 'cart',
  version: 1,
  storage: createJSONStorage(() => zustandStorage),
  partialize: (state) => ({ items: state.items }), // never persist actions or transient flags
  // Validation belongs in `merge` (or in the storage adapter): keep valid fields, fall back to the defaults.
  merge: (persisted, current) => ({ ...current, ...(cartSchema.safeParse(persisted).data ?? {}) }),
  // `migrate` is only for upgrading an older stored shape; it runs when the stored version differs.
  migrate: (persisted, version) => (version === 0 ? upgradeCartV0(persisted) : persisted),
}
```

Rules for persisted stores (opinion): persist preferences and small user choices only; never tokens (SecureStore) or server
data (query cache); bump `version` on every shape change and write a `migrate` that upgrades the old shape; validate what
you read from storage in `merge` (or a validating storage adapter) with a Zod schema, and treat a failed parse as "start from
the default".

## 5. Native specifics

- **No SSR, so a module-level store is fine.** There is no server render to leak state between requests; the Next-style
  store-per-request provider does not apply (opinion, from the platform: the app is a single JS runtime per process).
- **Screens stay mounted.** React Navigation does not unmount screens when you navigate away, in stack and tab navigators;
  only a popped stack screen unmounts (verified: <https://reactnavigation.org/docs/navigation-lifecycle/>). A
  `useState` on a tab screen therefore survives switching tabs (an earlier emulator measurement of 0 renders on switching
  back was removed and not repeated). State is lost when the screen is popped,
  on `router.replace`, or when the process dies. If it must outlive that, it is a route param or a persisted store.
- **MMKV under Jest** is an in-memory implementation chosen by the library, with `react-native-nitro-modules` mocked in
  `jest.setup.ts` (verified: `jest.setup.ts`, `src/lib/storage.test.ts`).
- **App restarts** reread MMKV; background process death is the same as a restart.
- **Device verification:** after changing a persisted store, force-stop and relaunch the app to prove the value survives, and
  read logcat for the migration `console.error` above.

## 6. Logout and user-scoped state

There is no native password form, no password grant and no native Google SDK (decided 2026-12-05; RFC 8252 and RFC 9700, and
Keycloak 26.2.5 has no standard exchange of a Google ID token for a public client; native Google needs Keycloak 26.6 or later;
verified: [research](work/2026-12-05-mobile-native-auth/research.md)). On iOS the email button opens a private session
(`preferEphemeralSession`, not tried on a device); `access_denied` from Keycloak counts as backing out.

Auth is Keycloak (OIDC authorization code + PKCE in the system browser, public client `wattprint-mobile`; realm in
`wattprint-fastapi/keycloak/realm`); FastAPI verifies the access token and serves `/users/me`. Session and push
device state lives in:

- **Refresh token**: SecureStore, one key `wattprint.refresh-token`, written only by `src/lib/auth-service.ts` through the
  storage built in `src/lib/auth-client.ts`. The realm has rotation on; a rotated token is saved
  before the new access token is returned (kept in memory and rewritten later if the save fails), and refreshes are single-flight. A 400 `invalid_grant` from the token endpoint
  removes it; a network error or 5xx keeps it.
- **Demo guest flag**: SecureStore key `wattprint.refresh-token-guest`, next to the token. A guest's refresh token belongs to
  the account service (`POST /demo/guest/refresh` and `/demo/guest/logout`, which hold the client secret and refuse non-guest
  tokens), every other one to Keycloak; the flag picks the endpoint, also after a restart. A guest is recognised in the UI by its
  email domain `guest.wattprint.local` (`isGuestEmail`, verified: `src/features/auth/guest.ts`, `src/features/auth/guest.test.ts`), like the web dashboard.
- **Push device token** (Android only): SecureStore key `wattprint.fcm-token`, written by `pushDevice` in
  `src/lib/session.ts` (through `src/lib/push-device.ts`) before `PUT /notifications/devices` and removed on
  `DELETE /notifications/devices` or local revocation. `wattprint.fcm-revoke` marks a local revocation that has not
  succeeded yet (offline); it is retried at launch, on foreground and before the next registration.
- **Account actions** (`kc_action`: edit profile, password, 2FA): a new browser round trip without `prompt=login`; the new
  tokens are kept only when their `sub` equals the current session's, otherwise they are revoked (`runAction`).
- **Access token** (15 min, Keycloak): memory only, in `createTokenProvider` (`src/lib/auth-token.ts`); never persisted or logged.
- **Session status**: `src/stores/auth-store.ts`, an in-memory Zustand store (`unknown | signedIn | signedOut`, optional user),
  never persisted. `bootstrapAuth` (`src/lib/session.ts`, started by `useSessionGate`) sets `signedIn` when a refresh token is
  stored, without asking the server (works offline), else `signedOut`; the route guard in `src/app/_layout.tsx` reads
  `useSessionGate` (`src/hooks/use-session-gate.ts`).

Sign-out is `signOutAndClear` (`src/lib/session.ts`): on Android it first deletes the FCM device registration
(`DELETE /notifications/devices`, each Firebase and API step capped at 5 s, aborting any queued `PUT`; if the delete fails, it revokes the
device token locally with `unregisterForNotificationsAsync()` and removes `wattprint.fcm-token`) and clears the
Android notification tray while the access token is still valid. Then `endSession` runs `clearUserScope()` (dropping
the cached JWT, clearing the query cache, and resetting `usePushPromptStore` and `pushDevice`), sets `signedOut`, and
runs the service sign-out (best-effort Keycloak `logout` with the refresh token; the stored refresh token is always
removed) (verified: `src/lib/session.test.ts`, `src/lib/push-device.test.ts`). When a session expires
(`handleSessionExpired`) or hits a non-network refresh error on Android, it also revokes the local FCM token with
`unregisterForNotificationsAsync()` and clears the tray, since the server can no longer accept an authenticated
`DELETE`. `beforeAccountDeletion` unregisters the device before `DELETE /users/me` and restores it if account
deletion fails while still signed in. `useSessionGate` repeats `clearUserScope()` when a signed-in session ends or
its user changes. Two stores are user scoped: `src/stores/auth-store.ts` (reset by `setSignedOut`) and
`src/stores/push-prompt-store.ts` (in-memory, reset by `clearUserScope()` via `reset()`). The rule for any store
added later:

| Store scope                                      | On logout                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Device-scoped (theme, locale, `watchPushPrompt`) | Keep. `preferences` is device scoped.                                                 |
| User-scoped (session, drafts, push prompt)       | Reset to initial state and remove its storage key.                                    |
| TanStack Query cache                             | `queryClient.clear()` (typed in `@tanstack/query-core`; verified: `QueryClient.clear(): void`) |

A user-scoped store exposes `reset: () => set(useXStore.getInitialState())` (verified: `getInitialState` is in the
vanilla store API, `node_modules/zustand/vanilla.d.ts`) and a logout function calls every `reset`, then
`useXStore.persist.clearStorage()` for persisted ones, then clears the query cache (opinion). Add a test per store that
proves the reset.

## 7. Testing and resetting

Pattern from `src/stores/preferences-store.test.ts` (verified):

```ts
beforeEach(() => {
  storage.clearAll(); // MMKV in-memory under Jest
  usePreferencesStore.setState({ theme: 'system' }); // back to the initial state
});

it('persists theme to MMKV', () => {
  usePreferencesStore.getState().setTheme('dark');
  expect(JSON.parse(zustandStorage.getItem('preferences') as string).state.theme).toBe('dark');
});
```

- Test the store through `getState()` and `setState()`, not through a component, unless a component's selector is the
  subject.
- Assert what was persisted by reading `zustandStorage.getItem(name)` and parsing; the stored envelope is
  `{ state, version }`.
- Reset in `beforeEach` with both `storage.clearAll()` and `setState(initial)`; the store is a module singleton and keeps its
  state across tests in one file.
- To test hydration or migration, write a JSON envelope into `storage` first, then `await store.persist.rehydrate()`.
  Not done in the repo yet (no store has a migration).
- RNTL 14 is async: `await render`, `await act` (verified: `README.md` "Jest setup").

## Checklist

- [ ] The state has the right home from section 1; query data is not in a store.
- [ ] Store in `src/stores` or `src/features/<name>/store.ts`; no UI imports; boundaries lint passes.
- [ ] Components select one value (or use `useShallow` for an object); none read the whole store.
- [ ] Persisted store: `name`, `version`, `partialize`, `migrate` for upgrades, validation in `merge`; no secrets.
- [ ] A user-scoped store has `reset()` and is cleared on logout; a test proves it.
- [ ] Colocated test resets MMKV and the store in `beforeEach` and asserts the persisted envelope.
- [ ] Relaunched on the phone and checked logcat for `E ReactNativeJS` after a persisted shape change.

## Anti-patterns

- Copying query results into a store with an effect (`useEffect(() => setItems(data))`).
- Persisting tokens or large lists in MMKV.
- `const store = useXStore()` in a component (re-renders on every change) or `(s) => ({ a: s.a })` without `useShallow`.
- Changing a persisted shape without bumping `version`: the old stored shape is shallow-merged silently. Bumping `version`
  without a `migrate`: the stored value is dropped and a `console.error` is logged.
- Validating stored data inside `migrate`; it only runs on a version change. Use `merge` or a validating storage adapter.
- Importing `react-native-mmkv` outside `src/lib/storage.ts`.
- A store that imports a component, a screen or another feature.
- Putting a Next-style store provider around the app "for SSR safety"; there is no SSR here.
- Clearing MMKV (`storage.clearAll()`) in tests without resetting the stores' in-memory state, or the reverse: other stores
  and keys are left inconsistent. Reset both, as the pattern in section 7 does.

## Sources

- Our code: `src/stores/preferences-store.ts`, `src/lib/storage.ts`, `src/app/_layout.tsx`, `src/hooks/use-nav-theme.ts`,
  `jest.setup.ts`.
- Zustand persist reference: <https://zustand.docs.pmnd.rs/reference/middlewares/persist>; installed source
  `node_modules/zustand/esm/middleware.mjs` and `zustand/middleware/persist.d.ts`.
- React Navigation lifecycle: <https://reactnavigation.org/docs/navigation-lifecycle/>.
- SecureStore: <https://docs.expo.dev/versions/latest/sdk/securestore/>.
- Design for the session store: `docs/superpowers/specs/2026-10-25-data-architecture-design.md`.
