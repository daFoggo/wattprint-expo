# Architecture digest

Use when adding a feature, a screen or a route, or when the boundary lint or the structure test complains. Full rules:
[docs/architecture.md](../../../../docs/architecture.md).

Imports point one way: `app` -> `screens` -> `shell` -> `features` -> `components` -> `lib`, `stores`, `hooks`, `i18n`.

## Decision matrix

| Need                                   | Where it goes                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| A route                                | A thin file in `src/app`: `export { X as default }`, or read params and pass          |
| A screen                               | `src/screens/<area>/<name>-screen.tsx`; the area is the tab or flow                   |
| UI of one area                         | `src/screens/<area>/components/`                                                      |
| Domain logic or UI of one domain       | `src/features/<name>` (`api.ts`, `schemas.ts`, `queries.ts`, `hooks/`, `components/`) |
| Composes 2+ features, used by 2+ areas | `src/shell`                                                                           |
| UI with no feature data                | `src/components` (only on the second use)                                             |
| Pure helper, app-wide store            | `src/lib`, `src/stores`                                                               |

## Never do

- Import another area, another feature, `../`, or a feature's `api.ts` from `screens` or `shell`.
- Import a layer above: `components` and lower never import `features`, `shell`, `screens` or `app`.
- Call `apiClient` outside `features/*/api.ts` (`src/lib/auth/session.ts` is the exception), or declare query keys and
  `queryOptions` outside `features/*/queries.ts`.
- Grow a .tsx past 300 lines, put a non-screen component at an area's top level, or add a barrel `index.ts`.
- Put a test beside its source: it goes in `__tests__/` in the same folder, which holds only test files
  (shared helpers: `src/test/`).

Every feature calls FastAPI through its `api.ts` (Zod schema, `apiClient`). Test fixtures live in
`src/features/<name>/fixtures.ts` and are imported only by tests. Screens that need more data may show a labeled
sample through `PreviewState`.

Guards: `eslint.boundaries.js`, `eslint.config.js`, `tests/guards/boundaries.test.ts`, `tests/guards/structure.test.ts`.
