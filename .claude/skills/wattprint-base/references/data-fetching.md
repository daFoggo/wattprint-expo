# Data fetching digest

Use for any request to the FastAPI backend, query keys, cache timing, or a data screen. Full rules and measurements:
[docs/data-fetching.md](../../../../docs/data-fetching.md); numbers in [docs/performance.md](../../../../docs/performance.md#4-data-and-re-renders).

## Decision matrix

| Need                  | Pattern                                                                                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any HTTP call         | Feature `<feature>/api.ts` calls `createApiClient` (`src/lib/http.ts`) with a Zod `schema` per call                                                                               |
| A failure             | Throw `ApiError`, `NetworkError` or `ContractError` (`src/lib/errors.ts`); never return fallback data                                                                             |
| Retrying              | Only `isRetryable` (network, 5xx), fewer than 2 times; mutations never retry; `ContractError` never                                                                               |
| Query key             | Factory in `<feature>/queries.ts`; the key holds every variable `queryFn` uses                                                                                                    |
| Freshness             | Defaults in `src/lib/query-client.ts` (`staleTime` 30 s); tune per query, never default to 0                                                                                      |
| Detail screen         | Show the cached list row at once (`placeholderData` or in the skeleton)                                                                                                           |
| Search box            | Debounce 300 ms with a small in-repo hook plus `keepPreviousData`                                                                                                                 |
| Screen states         | `src/components/states`: loading, empty, error and offline (`QueryState` for one query). Use `PreviewState` for labeled samples when a successful response has insufficient data. |
| Long lists            | FlashList v2 from a few hundred rows; row images use `expo-image` with `recyclingKey`                                                                                             |
| Login or refresh call | `auth: false`: no token sent, never triggers a refresh                                                                                                                            |
| Auth tokens           | `src/lib/auth/service.ts` (Keycloak OIDC + PKCE): refresh token in SecureStore (a rotated one persisted before use), one refresh in flight; access token in memory only           |

## Never do

- Return `[]`, `null` or a default object from `<feature>/api.ts` when the request fails.
- Set `staleTime: 0` as a default (opinion: a reopen or detail always refetches; the old measurement was removed).
- Put a token in a URL (the `onRequest` hook logs paths) or call `fetch` outside the client.
- Mirror query data into a Zustand store.
- Import a feature's `api.ts` from `screens`: read through its `queries.ts` and `hooks/`.

Query persistence is open in
[docs/superpowers/backlog](../../../../docs/superpowers/backlog/README.md).
Wappi streams SSE through `src/features/copilot/api.ts` (passing `capabilities: ['actions_v1']`). The chat hook aborts when the thread changes and refreshes the affected queries after a reply. Action mutations (`confirm`, `cancel`, `undo`) wait on `GET /copilot/actions/{id}/events` (`action_result` SSE) on 409 `action_running`, patch the thread cache, record settled rows in `settled-actions-store`, and refresh named resources; spoken confirmation calls `/copilot/voice/classify-reply` with an undoable-kind and confidence gate.
