# Release audit review (2026-12-12)

Budget: R1 plus scoped follow-ups. Used: R1 and R2.

| Repo | R1 base | R1 snapshot |
| --- | --- | --- |
| wattprint-expo | `019d3b1` | `0cb85b4` |
| wattprint-nextjs | `@{u}` | `9b36123` |
| wattprint-fastapi | `@{u}` | `c9061db` |

## R1

| Finding | Fix |
| --- | --- |
| Must: `useMyPicture` used an inline query key | `profileKeys.picture` and a `queryOptions` factory in the hook file (in `queries.ts` it pulled the auth client into every importer of the keys) |
| Minor: stats link said "by device" for a screen titled "by room" | label follows the same rule as the screen |
| Minor: orphaned `dailyAverageCost` | removed with its test |
| Minor: Now screen jumped while activity loaded | placeholder while loading |
| Should (web): realm change never reached a running Keycloak | the google-picture.sh script of wattprint-fastapi, idempotent; applied to the local realm and a fresh token carried `picture` |
| Minor (web): refused-stop message repeated the hold button's label | paragraph only for the click button, with its own text |

## R2 (scoped): fix 1

| Finding | Fix |
| --- | --- |
| Should: the link and the screen counted shared rooms differently (devices with 0 kWh) | `sharesRoom` in `features/stats/rooms.ts`, same query as the screen; test added |
| Minor: placeholder also showed when the activity list was not going to render | condition matches the list's own |

No third round: both fixes are a few lines, covered by the full check below.

Ruling: no component test for the web stop message. It is a render condition; a test needs a full plan fixture. Cost if wrong: a wrong line of text on a failed stop.

## Checks

| Command | Result |
| --- | --- |
| expo `pnpm format:check && pnpm check` | 177 suites, 1516 tests passed |
| expo `npx expo-doctor` | 1 check failed: `expo`, `expo-dev-client`, `expo-file-system`, `expo-router` are a patch or minor behind. Left as is: the lockfile is protected |
| web `pnpm check`, `pnpm build` | 17/17 and 3/3 tasks |
| fastapi realm | imported into a throwaway Keycloak; script run twice on the local realm |

Not checked: the `picture` claim on a real Google sign-in; production Keycloak still needs the script.

Skipped: the decoration request (SVG artwork). The owner dropped it on 2026-12-12 after three mockups.

## Release build on the phone (Pixel 8a, arm64, 2026-12-12)

| Measure | Result |
| --- | --- |
| Cold start (`am start -W`, 6 runs) | 673 ms first, then 478 to 522 ms |
| Scroll, Now tab | 661 frames, 0.30% janky, p99 11 ms |
| Switching tabs | 1598 frames, 0.44% janky, p99 11 ms |
| Scroll, Stats tab | 797 frames, 0.38% janky, p99 11 ms |
| Wappi idle 5 s | 0 frames rendered |

The dev build was put back afterwards. Light theme only on the phone; the changes are text and order.

## PERF items

| ID | Status |
| --- | --- |
| PERF-01 | done: the baseline above |
| PERF-02 | not needed: the device list has about 7 rows |
| PERF-03 | already fixed: recent alerts are one request |
| PERF-04, PERF-06, PERF-07 | not needed: each is conditional on profiler evidence, and no jank shows above |
| PERF-05 | partly done (`b5a5cb6`, Skia avatar); streaming was not profiled |
