# Review: card titles, section labels, weather pill, avatar size

Base: `5e3f5ef`. Snapshot: `9d92acc`. Budget: R1 full plus up to two scoped rounds; one round used.

## R1 (full, sdlc:reviewer, Opus)

Verdict: ship. Must 0, Should 0, Minor 3. tsc clean; jest on weather, now, design and Uniwind guards 47/47.

| Minor | Fix |
| --- | --- |
| Docs said dark weather tokens are Tailwind 400, but snow is cyan-300 | `docs/design-system.md` and the spec now say "400 (snow 300)" |
| Actionsheet section header skin edit not in the spec | Added to the spec's Decisions table (same no-uppercase rule; vendored and unused) |
| No test for the wettest-hour line | `now.test.tsx` fixture has three slots (20%, 70%, 40%); the test asserts "70% rain at" |

Not checked by the reviewer, fixed after: the chevron's 48 dp target hung 8 dp outside its 32 dp row, and Android
drops touches outside a parent's bounds. The row itself is now 48 dp with `-my-2 -mr-2`, so the whole target sits
inside its parent while the 32 dp circle stays on the card edge.

## Checks

- `pnpm format:check`: pass. `pnpm check` before the review: 1281/1282, the one failure a docs-links path in the
  research note, fixed (`scripts/docs-links.test.ts` 133/133 after).
- Device: Pixel 8a screenshots of Now (card title, chevron, weather pill, badge). Emulator check of the final
  chevron row: see the commit report.
