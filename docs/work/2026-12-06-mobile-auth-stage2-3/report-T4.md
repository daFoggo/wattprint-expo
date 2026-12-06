# T4 report (R9, R10 and household members)

## Files changed
- New: `src/features/household/api.ts`, `api.test.ts`, `hooks/use-home-error.ts`, `src/screens/no-home/no-home.test.tsx`, `src/screens/settings/home-members.test.tsx`.
- Edited: `src/features/household/{schemas,queries}.ts`, `components/{join-home,demo-home-picker}.tsx`, `src/screens/settings/home.tsx`, `src/i18n/locales/areas/noHome.{en,vi}.json`.
- Tests re-seeded (home via `setQueryData(householdKeys.home, ...)`, the session module mocked): `settings.test.tsx` (invite/demo/remove tests moved out), `now.test.tsx`, `billing-screens.test.tsx`, `alerts/stats/wappi/devices/plan` tests (session mock only), `mock-consistency.test.ts` (home cases removed). The home-query test in screens/shared was deleted (tested the mock cache).

## API used
- `GET /homes/current` (HomeRead -> `Home`; 404 `home_not_found` -> `null`; `detail` full->hourly; `isDemo = role === 'viewer'`; `province = province_code`).
- `POST /homes/invites/accept {code}`, `GET /demo/homes`, `POST /demo/homes/{key}/view`.
- `GET /homes/current/members`, `POST /homes/current/invites`, `PATCH|DELETE /homes/current/members/{id}`, `DELETE /homes/current/membership`.

## R10
Viewer gating already keyed on `role === 'viewer'` (alerts, devices detail, account, settings/home, notifications); unchanged. Write 403s (`home_read_only`, `demo_home_read_only`) map to text `noHome.readOnly`, shown by the members/leave/invite UI; no crash.

## Jest (verbatim)
```
Test Suites: 13 passed, 13 total
Tests:       91 passed, 91 total
(settings.test.tsx) Test Suites: 1 passed, 1 total / Tests: 15 passed, 15 total
```

## Not done / not checked
- Home profile form (type, area, occupants, billing day, province) still mock (`householdSettingsQuery`); province shows backend `province_code` as text, the picker list is still names.
- Not run: full suite, `pnpm check`, device check. `mock-data.ts` exports (`home`, `viewerHome`, ...) kept: tests and `provinces` still import them; `demoHomes` is now unused (not removed).
- `homeQuery` staleTime is 5 min; the settings-dev scenario no longer changes the home (other mock screens still follow the scenario).
- The privacy worker was editing `settings.test.tsx` and privacy files at the same time; their lint warning on unused imports there is theirs.
- Member `email` is parsed but not shown.
