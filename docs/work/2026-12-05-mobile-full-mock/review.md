# Review: full mock app

Base: `ef2f2bef783166f130036e0c9b440e60b6e860f7`. Budget: R1 + up to 2 scoped.

## Verify (before R1)

`pnpm format:check && pnpm check`: exit 0, 74 suites, 676 tests (jest warns a worker did not exit cleanly).
`npx expo-doctor`: 20/20.

## R1 (full): must=1 should=2 minor=2

1. Must: a picked home reverted after 30 s. Fixed: `homeQuery` keeps mock writes (`staleTime`/`gcTime: Infinity`); test failed first.
2. Should: device forecast was linear and did not match the bill. Fixed: share of the tiered house forecast; test failed first.
3. Should: the auth client change rides in the same tree. Ruling: it has its own record and R1
   (`../2026-12-05-mobile-native-auth/review.md`); commit it separately. Cost if wrong: a muddled commit history.
4. Minor: "Còn lại" summed rounded rows. Fixed after the loop: now the bill minus the top three.
5. Minor: the `error` scenario waits for two retries. Ruling: that is how a real network error behaves; the mock
   keeps it. Cost if wrong: a 3 s wait on a dev-only screen.

Round snapshot: `dbd7062b4d6271946f29c1760a2b11d40c41476b`.

## R2 (scoped): ship, must=0 should=0 minor=0

Noted outside scope: other mock-write queries had `staleTime` but no `gcTime`, so edits could drop after 5 minutes
unused. Fixed after the loop in every `src/features/*/queries.ts` with the same pattern. Not reviewed again.

## Final verify

`pnpm format:check && pnpm check`: exit 0. `npx expo-doctor`: 20/20 (before the review fixes; no dependency change since).
