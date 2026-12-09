# Architecture digest

Use when adding a feature, a screen or a route, or when the boundary lint complains. Full rules:
[docs/architecture.md](../../../../docs/architecture.md).

## Decision matrix

| Need                                   | Where it goes                                                                                                              |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A new domain (energy, dashboard, chat) | One folder `src/features/<name>` with its own api, schemas, queries, UI and tests                                          |
| A tab route                            | A flat file in `src/app/(app)/(tabs)`. `_layout.ios.tsx` renders `NativeTabs`, `_layout.tsx` JS `Tabs` + `FloatingTabBar`. |
| A detail route                         | A file in the Stack under `src/app/(app)`. Read any params and pass them to the screen.                                    |
| A screen body                          | `src/screens/<name>`. Compose features and shared components here.                                                         |
| Query data two tabs share              | The owning feature's query options and the TanStack Query cache.                                                           |
| Wiring (http, query client, storage)   | `src/lib`; app-wide stores in `src/stores`; strings in `src/i18n`                                                          |
| Something both features need           | Duplicate first; extract to `src/components` or `src/lib` only on the second use                                           |

## Slice shape

`<feature>/api.ts` (fetch + Zod parse, the only caller of the client), `<feature>/schemas.ts` (only fields the UI uses), `<feature>/queries.ts` (key factory and
`queryOptions`), `hooks/use-*.ts`, `components/`, `screens/*-screen.tsx`, an optional store file (`src/features/<name>/store.ts`), colocated `*.test.ts(x)`.
No barrel files. File names are kebab-case; component files are feature-prefixed.

## Never do

- Import `@/app`, `@/screens`, another feature or `../` from a feature (use `./` or `@/features/<self>/...`).
- Import `components`, `features`, `screens` or `app` from `lib`, `stores`, `hooks`, `i18n` or `env.ts`.
- Put screen logic in `src/app`, or add an `index.ts` that re-exports.
- Compose two features inside one of them: do it in `src/screens` or in the route.

`billing` and the `devices` list call FastAPI through `api.ts` (Zod schema, `apiClient`). `alerts`, `energy`, `household`
fixtures, `plan` and the device detail use Zod schemas, parsed fixtures, and query options whose functions call
`mockResponse` in `src/lib/mock.ts`. The developer screen at `/settings/dev` sets the
scenario through `src/stores/mock-scenario-store.ts` and resets the query cache.

Guards: `eslint.boundaries.js`, `scripts/boundaries.test.ts` (per-feature rules are generated from the folders in `src/features`).
