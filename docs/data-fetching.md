# Data fetching

Backend: external FastAPI (no Expo `+api` routes). Every feature calls it through its own `src/features/<name>/api.ts`; the demo guest and Keycloak token endpoints live in `src/lib/auth/service.ts`. Fixtures (`src/features/<name>/fixtures.ts`) are for tests only. Backend refusals carry a stable `code` next to `detail`: read it with `errorCode` (`src/lib/errors.ts`), never match the English text. Sources and claim labels: `docs/superpowers/specs/2026-10-25-data-architecture-design.md`.

## Rules

- All HTTP goes through `createApiClient` (`src/lib/http.ts`): Zod `schema` per call, timeout via AbortController linked to TanStack's `signal`, single-flight 401 refresh (retry once, re-read the token so a late 401 does not refresh twice), `onSessionExpired` when a refresh yields no token (once per refresh) or the retried request still gets 401. `auth: false` requests (login, the refresh call itself) send no token and never refresh. Never put tokens in URLs (the `onRequest` hook logs paths).
- Two things skip the schema, both through the same client (same 401 refresh): `rawBody` sends bytes or a Blob as they are (voice upload; give a slow one its own `timeoutMs`), and `stream()` returns the raw response with no total timeout, so the caller aborts it. SSE goes through `readSseEvents` (`src/lib/sse.ts`) with a Zod parser per event; bytes are read raw only for audio. JSON answers use `request` with a schema.
- Wappi's `streamChat` sends `capabilities` (chat and voice pass `['actions_v1']`) and opens an SSE response. `useChat` renders events as they arrive and aborts the request when the thread
  changes. After a reply completes, the hook invalidates the thread and conversation queries. Voice requests share the API
  client (verified: `src/features/copilot/api.ts`, `src/features/copilot/chat/use-chat.ts`).
- Wappi actions follow Propose, Confirm, Execute and Verify. `postAction` calls `POST /copilot/actions/{id}/{confirm|cancel|undo}` inside a per-action mutation scope (`wappi-action-<id>`, or `wappi-action-voice` in voice). When a concurrent confirm returns 409 with code `action_running`, `runWithWait` opens `GET /copilot/actions/{id}/events` (`streamActionResult`) and waits for the `action_result` SSE event, falling back to a thread refetch if the stream drops. Each settled result patches the thread cache with `setQueryData`, appends any `follow_up` proposal once, records an optimistic entry in `src/stores/settled-actions-store.ts` for Alerts and Plan, and refreshes the named `resources` through `src/screens/wappi/invalidate-resources.ts`. Spoken confirmation calls `POST /copilot/voice/classify-reply` (`classifyReply`, 25 s timeout) and runs `confirm` only for undoable kinds (`create_watch`, `set_notification_preference`, `start_plan`) at confidence >= 0.8 (`CONFIRM_AT`). Proposals expire after 10 min for user requests and 24 h for system suggestions (`provenance.source === 'system'`); `stop_plan` requires a press-and-hold (`HoldButton`). Semantic navigation targets resolve through the UUID-checked allowlist in `src/features/copilot/actions/targets.ts`, and device-only `ui_command` events (`set_theme`, `set_language`, `navigate`) apply through `src/features/copilot/actions/ui-command.ts` with snackbar Undo (verified: `src/features/copilot/hooks/use-action-mutations.ts`, `src/features/copilot/voice/confirm-by-voice.ts`, `src/screens/wappi/components/action-card.tsx`).
- Auth: Keycloak issues the tokens (`src/lib/auth/service.ts`: authorization code + PKCE, the browser step is injected from
  `src/lib/auth/client.ts` with `expo-auth-session`; realm URL `EXPO_PUBLIC_KEYCLOAK_URL`, default
  `https://auth-wattprint.ript.vn/realms/wattprint` (the API's issuer); redirect `<scheme>://auth`, one scheme per build
  (`wattprint`, `wattprint-dev`, `wattprint-preview`: `scripts/app-identity.js`),
  kept out of the router by `src/app/+native-intent.tsx`). The access token (RS256, 15 min) is the Bearer token for FastAPI
  (`EXPO_PUBLIC_API_URL`); the API client gets it from `fetchApiToken` (the service's `refreshAccessToken`) through
  `createTokenProvider` (`src/lib/auth/token.ts`: in memory, replaced 30 s before expiry, one fetch shared by concurrent
  callers). `src/lib/auth/session.ts` builds the app's `apiClient` from it: a 401 triggers a refresh, and `onSessionExpired` makes one
  more refresh through the provider (its token stays cached) and signs the user out only when Keycloak rejected the refresh token
  (null); a network failure or 5xx keeps the user signed in; a refresh that throws (offline, timeout) never fires
  `onSessionExpired` nor a second refresh. Sign-in primes the provider with its access token (verified:
  `service.test.ts`, `session.test.ts`). The token calls use form bodies outside `createApiClient` (they are
  the auth calls themselves). Sign-in sends `kc_idp_hint=google` only from the Google button (the email button shows Keycloak's
  own page: sign-in, register, reset, verify) and always `ui_locales` = the app language (verified:
  `client.test.ts`). Native account settings (`src/features/profile`) use the account service routes directly with `X-Step-Up` (or a fresh browser re-sign-in via `authService.reauthenticate` for TOTP users), keeping only 2FA setup (`CONFIGURE_TOTP`) and Google linking (`idp_link:google`) on `kc_action`; forgot password calls `POST /users/password-reset` with `auth: false`. A 409 with `code: account_deleting` has its own message
  (`src/features/auth/auth-error.ts`). FastAPI errors use `{detail}`; Keycloak's `{error, error_description}` is mapped to `ApiError`.
- Errors (`src/lib/errors.ts`): `ApiError` (FastAPI `{detail}` string or 422 list), `NetworkError`, `ContractError` (never retried). Throw; never return fallback data. `isRetryable` = network or 5xx.
- One `<feature>/api.ts` calls the client and parses; `<feature>/queries.ts` holds the key factory and `queryOptions`; the key contains every variable `queryFn` uses.
- Away periods come from `GET /energy/away` over the last 90 days (`awayPeriodsQuery`, keyed by home, detail level and Vietnam day). They only decorate charts: a failed read draws no band and shows no error. A missing `PlanDay.away` reads as `false` (verified: `src/features/energy/{api,queries}.ts`, `src/features/plan/schemas.ts`).
- Screens and `src/screens/layout` read through a feature's `queries.ts` and `hooks/`, never its `api.ts`; one endpoint belongs to one
  feature. Exception: the data export reads other endpoints in `features/privacy/api.ts` with its own contract, and
  `export.ts` only assembles. `src/lib/auth/session.ts` is the one caller of `apiClient` outside `features/*/api.ts`
  (checks: [architecture.md](architecture.md#rules)).
- Query defaults (`src/lib/query-client.ts`): `staleTime 30_000`, `retry` only if retryable and < 2, mutations never retry. Tune `staleTime` per query; do not default it to 0 (the profile query used to, while it only served a check screen; now every tab header reads it, so it uses the default).
- A detail screen shows its cached list row at once while the real request runs: as `placeholderData` (plan detail) or passed into the skeleton (device detail) (opinion: an earlier emulator measurement was removed and not repeated).
- Search inputs: debounce 300 ms with a small in-repo hook (no Pacer; none is needed yet) plus `keepPreviousData`.
- Connectivity: `initOnlineManager` (expo-network); focus: `useAppStateFocus`; gate screen polling with `subscribed: useIsFocused()` when needed.
- Loading is a skeleton per section (`src/components/states/skeleton.tsx`, `.claude/rules/ui.md`): each section waits for its own `useQuery`. Not `useSuspenseQuery`: queries in one component then run in serial, and `enabled` and `placeholderData` do not exist there (verified: <https://tanstack.com/query/latest/docs/framework/react/guides/suspense>). Use the shared empty, error and offline states in `src/components/states`; `QueryState` picks error, offline or skeleton for one query. A failed refresh keeps cached data visible
  with a banner. When a successful response has too little data to draw the screen, use `PreviewState` for labeled samples.
  Keep the sample out of the query cache (verified: `src/screens/stats/stats-screen.tsx`).
- Long lists (a few hundred rows or more): FlashList v2. FlatList is acceptable around ~100 rows. (opinion: an earlier text-only emulator comparison favoured FlashList at 500 and 1000 rows; that data was removed and not repeated. Measure with image rows on a device.)
- Images in recycled lists: `expo-image` with `recyclingKey`.

## Not decided yet

- **Query persistence** (MMKV + `@tanstack/react-query-persist-client` with `@tanstack/query-async-storage-persister`): deferred. The benefit (skipping a cold refetch) and the hydration cost are both unmeasured. Spike only when a real read-mostly screen (dashboard summary) exists: measure hydration, set `maxAge` (`gcTime >= maxAge`), `buster` = app version, persist only small summaries, never chat or large lists.
