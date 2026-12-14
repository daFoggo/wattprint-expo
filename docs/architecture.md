# Architecture

Decision (2026-10-25): **feature slices with thin routes**. Rationale and research: `docs/superpowers/specs/2026-10-25-data-architecture-design.md`. An example feature (`lab`, dummyjson) was built in this layout as a trial; boundary lint, colocated tests and thin routes worked without friction (opinion). The example feature was removed 2026-10-26.

Expo has no official feature-based standard (its guidance is type-based, routes only in `src/app`). Feature slices are our choice: one domain's api, schemas, queries, hooks, UI and tests live together, so a new domain (energy, dashboard, chat, auth) is one folder.

The Android app uses Expo SDK 58 and calls the same production Envoy gateway as the web dashboard. See [data fetching](data-fetching.md) and
[client state](client-state.md).

## Layout

```
src/
  app/                routes only: read params, render a screen, layouts, ErrorBoundary, +not-found
    (auth)/           sign-in, demo homes, forgot password
    (app)/            Stack for signed-in routes
      (tabs)/         flat tab routes (NativeTabs on iOS, floating JS tab bar on Android): index, stats, wappi, money, devices
  features/<name>/    api.ts          fetch + Zod parse; the only caller of the http client
                      schemas.ts      Zod DTOs + inferred types (only fields the UI uses)
                      queries.ts      key factory + queryOptions (mutations.ts if needed)
                      hooks/          use-*.ts composed hooks
                      components/     feature UI
                      screens/        *-screen.tsx rendered by routes
                      store.ts        feature Zustand store, only if needed
                      *.test.ts(x)    colocated (feature-specific extra folders are allowed)
  screens/            screen bodies (composition of features lives here)
  components/ui/      gluestack                       components/states/  loading, empty, error, offline, preview
  lib/                http, errors, auth-*, session, legacy-auth-storage, query-client, online-manager,
                      nav-theme, tab-bar-theme, storage, format
  stores/             app-wide stores (preferences, auth status)      hooks/  i18n/  env.ts
```

## Rules

The first three are enforced by `eslint.boundaries.js` (proved by `tests/guards/boundaries.test.ts`); the rest are conventions checked in review. `src/env.ts` is covered for alias imports only.

- A feature never imports `@/app`, `@/screens` or another feature; no `../` inside a feature (use `./` or `@/features/<self>/...`).
- `lib`, `stores`, `hooks`, `i18n`, `env.ts` never import `components`, `features`, `screens`, `app`.
- `components` never imports `features`, `screens`, `app`. `screens` never imports `app`.
- No barrel files in features (Metro evaluates every re-export at startup; unverified, but free to avoid). A component folder's `index.tsx` is a component root, not a barrel.
- Routes are thin: params in, screen out. Screen logic never lives in `src/app`.
- Extract to shared (`components/`, `lib/`) only when a second feature needs it, it has a nameable role, and its API is smaller than its implementation. Until then duplicate.
- Naming: kebab-case; `use-*.ts` hooks; `*-screen.tsx`; feature-prefixed components (`<feature>-row.tsx`).
- Cross-feature composition happens in `src/screens` or in routes, never inside a feature.

## Current features

The signed-in Stack hides native headers (verified: `src/app/(app)/_layout.tsx`). Each tab renders its own screen through
a flat route (verified: `src/app/(app)/(tabs)/_layout.tsx`). Feature data comes from FastAPI. Screens with insufficient
data can render labeled samples through `PreviewState` (verified: `src/screens/money`, `src/screens/stats`,
`src/screens/devices`, `src/screens/plan`). Tests import their own fixtures from `src/features/<name>/fixtures.ts`.

`auth` holds sign-in, guest and reset hooks. The Keycloak flow is in `src/lib/auth/service.ts`.
`profile` owns profile reads, native account settings and step-up verification.

Billing, devices, alerts, stats, energy, weather and plan use FastAPI. The Now screen composes those reads
without feature-to-feature imports. Plan queries are scoped by the active home and writes invalidate that
home's plan cache. The active plan remains readable from its frozen days when the tariff is unavailable
(verified: `src/features/plan`, `src/screens/now`, `src/screens/plan`).

| Feature | Current screens (`src/screens`) | Holds |
| --- | --- | --- |
| `devices` | `devices`, `now` | Device list, power and runs |
| `billing` | `money`, `devices`, `stats` | Current and past bills, tariff tiers and forecasts |
| `energy` | `now` | Live meter, usual usage, yesterday's usage and activity |
| `stats` | `stats` | Usage by range, peers, standby, rooms |
| `weather` | `now` | Current conditions and forecast |
| `alerts` | `alerts`, `now` | Alert inbox, watches and feedback |
| `plan` | `plan`, `money` | Savings plan, history, records |
| `profile` | `settings` | Account settings, sessions and step-up |
| `household` | `settings` | Home profile, members, role, demo homes |
| `privacy` | `settings` | Sent-outside log, retention, export, deletion |
| `notifications` | `settings`, `notifications` | Notification inbox, read state and preferences. Device registration uses `src/lib/push-device.ts`. |
| `copilot` | `wappi` | Chat over SSE, voice, widgets and consent |

`src/screens` also holds screens that belong to no feature: `auth` (sign-in, demo homes), `no-home`, `not-found`,
`route-error` and `app-header`.

(verified: `src/features`, `src/screens`.)

## Example feature

The throwaway `lab` example feature (routes, tab trigger, i18n keys) was removed 2026-10-26. The first real feature
follows the layout above.

## Open

- Per-tab `ErrorBoundary` (the root one replaces the whole shell).
- Import cost of barrels: verify with Expo Atlas if a barrel is ever proposed.
