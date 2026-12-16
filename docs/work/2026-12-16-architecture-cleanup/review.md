# Review

Base `f945aaa`. Budget: R1 full (Opus) and up to two scoped follow-ups.

An earlier R1 on another host reported `must=1 should=4 minor=1`; only its header survived, so R1 was run again.

## R1 (`f945aaa..1f950e0`): must=1 should=3 minor=2

| # | Finding | Result |
| --- | --- | --- |
| 1 Must | `ActionRow` without `onPress` was a dead button with a chevron | Fixed in the shared component: it draws as `InfoRow` |
| 2 Should | Spec items marked done but not done (COMP-07, PERF-01, PERF-04 x2, typecheck, performance.md) | COMP-07 and performance.md done; rulings below for the rest |
| 3 Should | Docs and skill still described `shell`, `src/skin`, `ListRow`, `SheetHeader` | Fixed |
| 4 Should | camelCase transforms without raw-shape tests; household test used `expires_at` | Fixed |
| 5 Minor | A viewer could open `/add-watch` by link | Fixed: redirect to `/alerts` |
| 6 Minor | `QueryState` offline rule changed without a note | Commented |

## Rulings

- `ActionRow.onPress` stays optional (spec 2.3 said required). Why: preview and read-only lists reuse the same row, and one
  fallback covers every call site. Cost if wrong: a forgotten handler shows as a static row, not as a type error.
- Past bills, device runs and plan history stay as `ListGroup` cards (PERF-01). Why: short bounded lists inside a page
  scroll; `docs/performance.md` section 2 keeps FlashList for hundreds of rows. Cost if wrong: slow scroll on very long history.
- The push prompt effect stays (PERF-04). Why: it clears a request that cannot be offered; without it the sheet would open
  later, out of context. Cost if wrong: none seen.
- The Wappi `liveRef` effect stays (PERF-04). Why: it keeps action identities stable so FlashList cells do not re-render.
  Cost if wrong: one extra effect per render.
- `typecheck` keeps `expo customize tsconfig.json` (HYG). Why: without `expo-env.d.ts` (gitignored, absent in CI)
  `tsc --noEmit` fails. Cost if wrong: the check writes a generated file.

## Device check (2026-12-16, Pixel 8a, debug build, demo home as guest)

Seen working, no JS error in logcat: home, rooms stack bar, past bills, devices, alerts, account, privacy,
notifications (guest state), Wappi consent sheet. `wattprint-dev:///add-watch` sends a viewer to the alerts page.

## Not checked

Needs a signed-in owner: the add-watch modal (back button while saving, look next to the tab bar), the inbox list,
Wappi streaming.
