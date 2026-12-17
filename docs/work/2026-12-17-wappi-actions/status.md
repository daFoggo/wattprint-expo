# T6: Wappi in-app actions, Expo client

Plan: `wattprint-fastapi/docs/work/2026-12-17-wappi-actions/` (spec, plan T6, research 1.2, 3.4, 3.5). Lane L, ponytail, TDD (tests written first, seen failing).

## Decisions

- **Where code lives.** The boundary lint forbids a feature importing another feature, so the resource-to-query-key map cannot sit in `features/copilot/actions/` (plan said so). Split:
  - `features/copilot/actions/`: `schemas.ts` (Action, ActionResult, UiCommand, Target), `targets.ts` (target -> Expo route allowlist), `ui-command.ts` (theme, language, auto navigate).
  - `features/copilot/hooks/use-action-mutations.ts`: confirm, cancel, undo with scope `wappi-action-<id>`, patches the stored thread first, then calls a `refresh` callback.
  - `screens/wappi/invalidate-resources.ts` + `use-action-mutations.ts`: the map to alerts, plan and notification keys, and the hook that voice can reuse (`useActionMutations(homeId, threadId, actionId)`). `voice-screen.tsx` is in the same screen area.
- **Capabilities are opt-in per call.** `streamChat(..., capabilities = [])`. Chat passes `['actions_v1']`; voice (not touched here) sends none, so it never receives write tools until its own task wires confirm.
- **Unknown events.** `readChatEvents` skips an event name it does not know and an unreadable `action_proposal`/`ui_command`. A malformed core event (`meta`, `step`, `token`, `done`, `error`) still fails the answer.
- **Lists are tolerant.** `reply.actions` and `reply.ui_commands` drop unreadable items (same as widgets).
- **Snackbar action.** `showSnackbar(text, action?)` gained one optional button for "Done · Undo".
- **WATCH_TOOLS removed.** A watch now exists only after a confirm, which refreshes `watches` by the result's `resources`.
- **Not stored in cache by result.** Only the card (stored thread) is patched with `setQueryData`; the other keys have no row in the result, so they are invalidated.

## Not done

- Voice confirm (T5).
- No `setQueryData` for notification preferences (the result carries no preference row).
- Device check on the Pixel 8a was not run: the screen was black/locked, `.env` points at the public API (creating proposals there would leave production data), and no local Keycloak user is available to the worker. The card flow is covered by the jest integration test in `src/screens/wappi/components/__tests__/workspace.test.tsx`. No screenshots were taken.
