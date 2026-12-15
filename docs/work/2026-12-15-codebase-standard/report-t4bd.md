# T4b + T4d report (2026-12-15)

Uncommitted, on top of HEAD `670f0d5`. Review (R1) is T6 and was not run here.

## Split files

Lines exclude blanks and comments. "Old" is HEAD.

| File (under `src/`) | Old | New | Moved to |
| --- | --: | --: | --- |
| `screens/wappi/components/workspace.tsx` | 768 | 266 | `screens/wappi/` components and hooks |
| `screens/wappi/voice-screen.tsx` | 260 | 61 | voice components and hooks |
| `screens/wappi/components/chat-thread.tsx` | 324 | removed | `answer-card.tsx` (299), `chat-bubble.tsx`, `thread-skeleton.tsx` and others |
| `screens/wappi/components/conversation-sheet.tsx` | 263 | 179 | `conversation-row.tsx` |
| `features/copilot/components/widget-view.tsx` | 298 | 74 | `screens/wappi/components/widgets/`, one file per kind |
| `screens/alerts/alerts-screen.tsx` | 421 | 234 | `screens/alerts/components/` |
| `screens/devices/device-detail-screen.tsx` | 509 | 274 | `screens/devices/components/` |
| `screens/stats/rooms-screen.tsx` | 375 | 141 | `screens/stats/components/` |
| `screens/stats/stats-screen.tsx` | 407 | 248 | `screens/stats/components/` |
| `screens/stats/usage-screen.tsx` | 410 | 214 | `screens/stats/components/` |
| `shell/add-watch-sheet.tsx` | 408 | 232 | `shell/` |

Largest source `.tsx` in both scopes: 299 lines.

## Audit findings

Done, for the parts inside the two write scopes:

- Screens and data: ARCH-01, 02, 03, 04; ROUTE-01, 03; SIZE-01, 02, 03; LOGIC-01; DUP-01, 02; PERF-01 to 06;
  SAMPLE-01, 02; TEST-01; COMP-01; COMP-02 (ActionsheetScrollView only).
- Shared (wappi, copilot): PLACE-01; COMP-05; PERF-01; PERF-02 (StreamingText comparator); ARCH-06 (no screen
  imports `features/copilot/api`); STATE-01 (copilot thread store); DUP online hook (`useOnline`).
- Shared DEAD-02: no copilot export is left without a caller; test-only exports are kept.

Not done:

| Finding | Reason |
| --- | --- |
| PERF-03, `use-chat.ts` and `use-voice-task.ts` | Rejected. React Compiler bails out on both files (`finally` clause, `for await`), so the manual `useMemo`/`useCallback` are the only memoization there. Verified by running `babel-plugin-react-compiler` on the two files. |
| PERF-03, `src/lib/session.ts` listener flag | Outside write scope. |
| COMP-02 SectionLabel and SwitchRow swaps | Would change the UI. |
| COMP-02 `Input variant="composer"` | `src/skin` is outside write scope. |
| `isUnassigned` label comparison in widgets | The backend sends no unassigned flag. |
| ARCH-07 snackbar calls from features | The spec allows features to call the snackbar. |
| DOC-01 and doc content | T5/T6. Only moved paths were updated. |
| Lint rule against screen-to-screen imports | T5. |
| `activeWatches` one-line filter in device detail | Left in the screen: one line. |

## Checks

- Jest over both scopes plus `tests/routes` and `tests/guards`: 72 suites, 676 tests passed. Jest prints "A
  worker process has failed to exit gracefully" (leaked timer or handle, not investigated).
- `pnpm typecheck`: no errors.
- ESLint (`--max-warnings=0`) and Prettier on changed files: clean.
- Test comparison with HEAD: titles 292 to 311, `expect(` 799 to 828, no assertion removed.
- Not run: full suite, device check.
- Seen failing outside scope: `screens/settings` email-sheet and password-sheet suites ("app.config.ts sets no
  URL scheme").

## Edit outside the write scopes

`src/screens/settings/components/delete-chats-row.tsx`: one import path, after `use-conversation-actions` moved to
`features/copilot/chat/`.
