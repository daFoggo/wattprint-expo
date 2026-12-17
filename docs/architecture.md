# Architecture

How the code is laid out and which layer may import which. Written 2026-10-25, rewritten 2026-12-15 against Expo SDK 58
(`expo` 58.1.4), React Native 0.88.2 and `expo-router` 58.1.1 (verified: `README.md` "Pinned versions"). Related:
[components.md](components.md) (composition, shared pieces), [data-fetching.md](data-fetching.md),
[client-state.md](client-state.md), [design-system.md](design-system.md), [performance.md](performance.md).

Labels: **(verified: ...)** names the file or command checked. **(opinion)** is our choice, not proven.

The decision is **feature slices with thin routes** (2026-10-25, research in
`docs/superpowers/specs/2026-10-25-data-architecture-design.md`). The 2026-12-15 standard adds `src/screens/layout`, fixed places
inside a screen area, a file size limit and machine checks (record: `docs/work/2026-12-15-codebase-standard/spec.md`).
Expo has no official feature-based layout, so this one is ours (opinion). The app calls the same Envoy gateway as the
web dashboard.

## Layout

```
src/
  app/                       routes only: read params, render one screen; layouts, ErrorBoundary, +not-found
    (auth)/                  sign-in, forgot password
    (app)/                   signed-in Stack
      (tabs)/                flat tab routes: index, stats, wappi, money, devices
  screens/<area>/            <name>-screen.tsx, plus the area's own hooks, pure helpers and preview data (.ts)
    components/              pieces only this area renders
  screens/layout/            pieces that compose several features, shared by two or more areas or used by a layout
  features/<name>/           one domain: api.ts, schemas.ts, queries.ts, pure logic (.ts)
    hooks/  components/      composed hooks and feature UI
  components/
    layout/                  app-free headers and detail screen frame
    charts/                  bar chart, line chart, stack bar
    shared/                  presentational pieces with no app data
    states/                  skeleton, empty, error, offline, query and preview states
    ui/                      vendored gluestack; ui/skin/ holds its style tokens
  lib/                       app wiring and pure functions that two or more domains use
    domain/                  pricing and forecast rules used by several domains
    auth/                    Keycloak client, service, token, redirect, PKCE, session
  hooks/  stores/  i18n/     app-wide hooks, Zustand stores, i18next and locales
  env.ts  global.css         validated env, theme
  test/                      shared test helpers (render.tsx), imported only by tests
tests/
  guards/                    repo-wide checks
  routes/                    route tests (Expo Router reads every file in src/app as a route)
plugins/                     config plugins, each with its test
```

Create only the folders a domain needs. A large feature groups its pure modules in subfolders: `copilot` has `actions/` (proposal cards, confirm, cancel, undo, `action_result` SSE, settled-action rows, deep-link allowlist, device-only UI commands), `chat/`,
`voice/` (hands-free voice loop, spoken confirmation via `classify-reply`) and `widgets/` (verified: `src/features/copilot`).

## Dependency direction

```
app  ->  screens  ->  features  ->  components  ->  lib, stores, hooks, i18n, env
```

A layer imports layers to its right, never to its left. It may skip layers: a screen imports `components` directly.
`components/ui/skin` is a leaf for `components` (lint stops `lib` and lower from importing it; review covers the layers above).
Three more limits apply:

- `screens/<a>` never imports `screens/<b>`. Move the shared piece to the place the table below names.
- A feature never imports another feature. Compose two features in `screens`.
- A feature never imports with `../`. Use `./` or `@/features/<self>/...`.

## Where does this code go?

| You are adding | Put it in |
| --- | --- |
| A new page | A file in `src/app` and `src/screens/<area>/<name>-screen.tsx` |
| UI that one area renders | `src/screens/<area>/components/` |
| UI of one feature that two or more areas render | `src/features/<name>/components/` |
| UI that composes several features, for two or more areas or a layout | `src/screens/layout/` |
| UI that knows nothing about app data | `src/components/shared/` or `src/components/charts/` |
| A header, tab bar, page frame or toast | `src/components/layout/` |
| A loading, empty, error or offline state | `src/components/states/` |
| A backend call | `src/features/<name>/api.ts` |
| A query key or `queryOptions` | `src/features/<name>/queries.ts` |
| A mutation | `src/features/<name>/hooks/use-<thing>-mutations.ts` |
| Pure logic of one domain | `src/features/<name>/` |
| Pure logic that two or more domains use | `src/lib/` |
| Pure logic or preview data of one screen area | `src/screens/<area>/` |
| A hook that belongs to no domain | `src/hooks/` |
| Client state beyond one component tree | `src/stores/` ([client-state.md](client-state.md)) |
| A user-visible string | `src/i18n/locales/areas`, same key in `en` and `vi` |

Before you write a new sheet, stepper, icon wrapper or date helper, check the list in
[components.md](components.md#shared-building-blocks). The rule for when to extract is in
[components.md](components.md#8-when-to-extract-a-component).

## Routes

A route reads its params and renders one screen. It takes one of two forms:

```ts
// No params.
export { BillsScreen as default } from '@/screens/money/bills-screen';

// Params: a wrapper reads them, so the screen takes plain props.
export default function DeviceDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  return <DeviceDetailScreen deviceId={firstParam(id) ?? ''} />;
}
```

`firstParam` is in `src/lib/route-params.ts`. Tab files are flat in `src/app/(app)/(tabs)`; detail screens are in the
`(app)` Stack, which hides native headers (verified: `src/app/(app)/_layout.tsx`).

## Naming

| Thing | Name |
| --- | --- |
| Every file, JSON included | kebab-case |
| Screen | `<name>-screen.tsx` with one named export `XxxScreen`, no default export |
| Component | named after what it renders, with no feature prefix: the folder already names the feature |
| Hook | `use-<thing>.ts` |
| Store | `src/stores/<name>-store.ts` |
| Preview data of an area | `screens/<area>/preview-data.ts` |
| Test fixtures of a feature | `features/<name>/fixtures.ts`, imported only by tests |
| Test | `<folder>/__tests__/<source name>.test.ts(x)` |

One domain can have different names in the feature, screen and route layers. Keep these:

| Feature | Screen area | Route | Locale file |
| --- | --- | --- | --- |
| `billing` | `money` | `/money` | `money` |
| `copilot` | `wappi` | `/wappi` | `wappi` |
| `household` | `settings`, `no-home` | `/settings/home` | `home`, `no-home` |
| `energy` | `now`, `stats`, `activity` | `/`, `/stats`, `/activity` | `now`, `stats` |
| `profile` | `settings` | `/settings/account`, `/settings/sessions` | `account` |

## File size and splitting

A .tsx file holds at most 300 lines, not counting blank and comment lines. `src/components/ui` and tests are exempt.
When a file grows past that, split it by what the part is, in this order:

1. Logic without React goes to a .ts module with a test.
2. State and effects that belong together go to a `use-<thing>.ts` hook.
3. A section, row or sheet goes to the area's `components/`.

Split into named variants or composed parts, not into boolean props ([components.md](components.md)).

## Tests

A test under `src/` lives in a `__tests__/` folder next to the code it tests, and is named after that source file, as in
`wattprint-nextjs`. That folder holds only test files, because Jest runs all of it; shared helpers go in `src/test/`
(outside `screens/` a test may be named after its folder, like `skin.test.ts`). Repo-wide checks are in `tests/guards/`, route tests in `tests/routes/`, and a plugin's test sits
beside the plugin.

## Rules

Each rule below fails `pnpm check`. `R` numbers come from `docs/work/2026-12-15-codebase-standard/audit-architecture.md`.

| Rule | What fails | Checked by |
| --- | --- | --- |
| Feature slice | A feature imports `app`, `screens`, another feature or `../` | `eslint.boundaries.js` |
| Lower layers | `lib`, `stores`, `hooks`, `i18n` or `env.ts` imports UI, `skin`, `features`, `screens` or `app`; `components` imports `features`, `screens` or `app`; `skin` imports an app layer | `eslint.boundaries.js` |
| R1 | A screen area imports another area; `screens/layout` imports another area; either one imports with `../` | `eslint.boundaries.js` |
| R2 | `src/app` imports a feature, or anything from `screens` that is not a `*-screen` file | `eslint.boundaries.js` |
| R3 | A screen imports `@/features/<name>/api` | `eslint.boundaries.js` |
| R4 | `apiClient` is imported outside `features/<name>/api.ts` (`src/lib/auth/session.ts` defines it) | `eslint.boundaries.js` |
| R5 | `components` imports `lib/auth` or `lib/http`; `import()` or `require()` of an `@/` path | `eslint.boundaries.js`, `eslint.config.js` |
| R6 | A .tsx directly in `screens/<area>/` that is not a `*-screen.tsx` with one named `XxxScreen` export | `tests/guards/structure.test.ts` |
| R7 | A route (layouts and `+native-intent` aside) in neither form above | `tests/guards/structure.test.ts` |
| R8 | A file directly in `screens/layout/` that neither `app` nor two screen areas import | `tests/guards/structure.test.ts` |
| R9 | Two features call one endpoint. The privacy export may also call `/homes/current`, `/homes/current/members`, `/users/me` and `/users/me/preferences` | `tests/guards/structure.test.ts` |
| R10 | A name that is not kebab-case; a test outside `__tests__/` or not named after a source file; a non-test file inside `__tests__/` | `tests/guards/structure.test.ts` |
| R11 | A .tsx over 300 lines | `max-lines` in `eslint.config.js` |
| R12 | Imports out of order | `import/order` in `eslint.config.js` |
| R13 | A store not classified in the test, or a user-scoped one that `clearUserScope()` does not reset | `tests/guards/structure.test.ts` |

Shipping code only for R3, R4, R11 and the `import()` ban: tests may mock an `api` module or import it.

`tests/guards/boundaries.test.ts` proves the lint rules, one case per rule. Other guards in `tests/guards/` cover colours,
Uniwind classes, contrast, loading states, app config and doc links.

Review checks the rest, because no tool does:

- No barrel files. Metro evaluates every re-export at startup (unverified, but free to avoid). A component folder's
  `index.tsx` under `components/ui` is a component root, not a barrel.
- Screen logic never lives in `src/app`.
- One name per function: search `lib` and `features` before you write a helper.

## Current features

Feature data comes from FastAPI. A screen without enough data can show a labeled sample through `PreviewState`
(verified: `src/components/states/preview-state.tsx`).

| Feature | Holds |
| --- | --- |
| `alerts` | Alert inbox, watches and feedback |
| `auth` | Sign-in, guest and password reset hooks. The Keycloak flow is in `src/lib/auth/service.ts` |
| `billing` | Current and past bills, tariff tiers and forecasts |
| `copilot` | Chat over SSE, in-app actions (`actions_v1`: confirm, cancel, undo, `action_result` SSE, UI commands, `follow_up`, system proposals), hands-free voice loop with spoken confirmation, and widget data (including `plan_progress`) |
| `devices` | Device list, power, runs and forecasts |
| `energy` | Live meter, usage by range, standby, rooms, peers and activity |
| `household` | Home profile, members, roles, invites and demo homes |
| `notifications` | Notification inbox, read state, preferences and push routing (`wappi` with `conversation_id`, `plan_checkin`). Device registration is in `src/lib/push-device.ts` |
| `plan` | Savings plan, history and records. Queries are scoped by the active home |
| `privacy` | Consents, sent-outside log, retention, export and deletion |
| `profile` | Account settings, sessions and step-up verification |
| `weather` | Current conditions and forecast |

(verified: `src/features`.)

## Open

- Per-tab `ErrorBoundary`: the root one replaces the whole shell.

## Checklist

- [ ] The new file is where the "Where does this code go?" table says.
- [ ] Imports point right in the dependency direction; no screen area imports another.
- [ ] The route only reads params and renders one screen.
- [ ] No .tsx over 300 lines.
- [ ] The test is in `__tests__/` next to the code.
- [ ] `pnpm check` passes.

## Anti-patterns

- A `screens/` folder inside a feature. Screens live in `src/screens`.
- A component file placed directly in `screens/<area>/` beside the screen.
- Importing a piece from another screen area instead of moving it.
- A new file in `lib` or `components` for a single consumer.
- An `index.ts` that re-exports a folder.

## Sources

- Our code: `eslint.boundaries.js`, `eslint.config.js`, `tests/guards/`, `src/`.
- Reference standard: docs/project-structure.md in the `wattprint-nextjs` repo.
- Expo Router, routes directory: <https://docs.expo.dev/router/basics/core-concepts/>.
