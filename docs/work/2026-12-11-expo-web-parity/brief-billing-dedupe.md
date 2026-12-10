Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/data-layer.md,
docs/architecture.md first. Test first where behaviour changes, no new dependency, smallest complete change. Do not
commit, do not ask questions.

Review finding: /billing/current and /billing/devices/forecast are fetched three times with their own schemas and query
keys: src/features/billing (api.ts, queries.ts), src/features/devices (api.ts, queries.ts) and src/features/stats
(api.ts). Keep one copy, the billing feature's. Features may not import each other, so the screens (src/screens/devices,
src/screens/stats) use the billing queries and pass plain values into the devices/stats helpers. Delete the duplicate
fetchers, schemas and keys. A pull to refresh on one screen then updates the same cache everywhere. Keep each screen's
behaviour (404 codes handled as data states, restricted member rules). Update tests.

Done means: pnpm format:check && pnpm check passes. Report files changed.
