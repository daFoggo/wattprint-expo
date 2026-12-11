# Review: UI feedback (tab bar, design system, Wappi, home)

Base: `3cacc75`. Lane M. Spec: [spec.md](spec.md).

## R1 (full, sdlc:reviewer)

| # | Finding | Outcome |
| --- | --- | --- |
| Must 1 | `disliked` mood mapped to a missing state | Fixed: maps to `sad`; `moods.test.ts` covers every mood |
| Should 2 | Wappi kept animating on an unfocused tab | Fixed: `useScreenFocused` stops `live` in the workspace |
| Should 3 | iOS `minimizeBehavior` removed | Ruling: the owner's complaint is the collapse animation, on both platforms. Cost if wrong: one prop back |
| Minors | Stale font sentence, banner line count in docs, duplicate `HeadlineEm`, unused PNGs | Fixed |

## After R1

The home was redesigned three times with the owner watching the emulator (bubbles, then a copy of the web card, both
rejected; then the design-system version). The last version was checked on the emulator and by the full check, not by
a second review round: the owner moved on to finishing features first. Open for the owner: the alert banner and
alert screens still look rough (debt.md, 2026-12-11).

Verify: `pnpm format:check && pnpm check` EXIT 0, 152 suites, 1268 tests.
