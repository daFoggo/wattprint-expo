# Review: mobile auth stage 2-3

Base: 8c0d4f9415b5acb72db55d0d0b921a65c02b4561. R1 snapshot: dddcc17ea9948179cc36c2018d13c345158799eb.

## R1 (full, Opus): must=3 should=2 minor=5, all fixed in one pass

| # | Finding | Fix | Test |
|---|---|---|---|
| 1 | Member `name: null` broke the members list | `memberReadSchema.name` nullish; name falls back to email | `household/api.test.ts` |
| 2 | Viewer could not withdraw a consent | consent switches no longer disabled for a viewer | `privacy.test.tsx` |
| 3 | Guest saw invite form and Keycloak rows; `isGuestEmail` unused | `HomeSettings` and `AccountSettings` read `useMe` | `settings.test.tsx` |
| 4 | Home save showed "Saved" for a cache-only write | name sent by `PATCH /homes/current`; error shown | `home-members.test.tsx`, `api.test.ts` |
| 5 | Wappi consent read as "not granted" while loading | send waits for pending, retries on error | `wappi.test.tsx` |
| 6 | `home_not_found` -> null written twice | `orNoHome` moved to `lib/errors.ts` | existing |
| 7 | `auth-error.ts` read `body.code` by hand | uses `errorCode` | existing |
| 8 | `openBrowserAsync` without `.catch` | catch shows `account.actionFailed` | `settings.test.tsx` |
| 9 | Double tap starts two Keycloak flows | ignored while `action.isPending` | covered by guard |
| 10 | `toDetail` duplicated | `toDetail` exported from `household/schemas.ts` | existing |

Declined to judge by the reviewer, kept as is: R12 "members" on Privacy (shown in Home settings and the export), guest can see "Delete account" (spec hides only edit, security, invite code), invite sheet creates a new code per open.

Ruling: privacy `fetchMembers` keeps its own schema — it is the export's shape (email nullable, no mapping) — cost if wrong: two schemas for one endpoint.

Not checked: Android `Sharing.shareAsync` resolving before the file is read; Hermes `atob` on unpadded JWT payloads; any device run.

Verify after the fix pass: `pnpm format:check && pnpm check` -> 85 suites, 766 tests, lint 0 warnings, tsc clean.

## A/B (household profile + members on Privacy)

Base: 8c0d4f9415b5acb72db55d0d0b921a65c02b4561. R1 snapshot: 33ed2da9b48a4f61a775d40fd4ada4b75fffbc52.

### R1 (full, Opus): must=1 should=1 minor=3, all fixed in one pass

| # | Finding | Fix | Test |
|---|---|---|---|
| 1 | Two-decimal area check used float equality: 72.57 rejected, so a home loaded with 72.57 could not be saved | tolerance check in `homeProfileSchema` | `home-members.test.tsx` (save 72.57, rename a home loaded with it) |
| 2 | remove/leave/province errors drawn behind the open sheet, stale after close | error inside each sheet, `reset()` on close | `home-members.test.tsx` |
| 3 | Unnamed member shown as a blank row | label `household.member` (rows, sheet title, button label) | `home-members.test.tsx` |
| 4 | Fixtures used fake province codes | real codes `01`, `79` | fixtures |
| 5 | Province row showed the raw code while names load | shows `household.unset` until the name is known | existing |

### R2 (scoped, Sonnet): verdict ship, one minor (remove button label of an unnamed member) fixed after the loop with an assertion.

Verify: `pnpm format:check && pnpm check` green on the final tree (see the run at hand-off).

### Device (emulator Medium_Phone_API_37.0, local Keycloak + API, dev build rebuilt with expo-sharing)

| Item | Result |
|---|---|
| Sign in (Keycloak, email) | pass |
| Home profile save (area 72,57; 3; day 15; province from `GET /homes/provinces`) | pass: DB held 72.57, 3, 15, `01` |
| Members on Privacy (owner) | pass |
| `kc_action` UPDATE_PASSWORD, then cancel | pass: Keycloak page opens, app returns signed in |
| Export data + share sheet | pass (after native rebuild; the old build showed the error text) |
| Delete account (throwaway user) | pass: app signed out, row gone in account DB, user gone in Keycloak |
| `kc_action` edit profile, 2FA setup, sessions | not run |
| Delete-account status 202 vs 204 | not distinguished on device |

