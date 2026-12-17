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

## T9: Phase 2 action cards (2026-12-18)

Lane M, tests first. `pnpm format:check && pnpm check` green (234 suites, 1758 tests).

- **Cards:** `stop_plan` confirms only by a hold (`components/shared/hold-button.tsx`, 1.2 s, a tap does nothing, a screen reader's activate action confirms at once); it stays a hold after an `upstream` or request error. `alert_feedback` is a tap. The server `preview.note` ("cannot be undone") shows under the preview. `start_plan` keeps Undo while `undo` is set (existing card logic).
- **Widget:** `plan_progress` (`widgets/plan-progress-widget.tsx`): an unknown `verdict` word gives no badge, null `saved_vnd` drops the money figure, null `band_kwh` is accepted, the link opens `/plan/[id]` only for a UUID id.
- **follow_up:** `ActionResult.follow_up` (unreadable one is dropped) joins the answer once as its own card, after the confirmed one.
- **Settled rows:** `stores/settled-actions-store.ts` (cleared on sign-out, listed in `STORES`). The chat card writes it (`settledFrom`, `features/copilot/actions/settled.ts`); Alerts `WatchList` shows a "Saving" row and hides an undone or cancelled watch; Plan shows `PlanSettled` (starting / stopping). An entry is dropped once the server list shows it.
- **Strings:** vi and en, same keys (`wappi.action.hold`, `wappi.widget.planProgress`, `wappi.reply.plan_progress`, `alerts.watch.settling`, `plan.settled`).
- **Voice:** the voice runner finds the card in the thread cache and writes the settled store like a tap (confirm, cancel, undo).
- **Not done:** Sdlc R1 review and the verifier were not run. Device check NOT RUN (no write account, same blocker as T6). The hold gesture and the new rows were only exercised in jest.

## Phase 3 and Opus R1 fixes (2026-12-18)

- **Phase 3 (`96d06d5`):** `ActionSchema` parses `provenance` (`source: 'system'` shows the "Suggested by Wappi" label and hours-left countdown for 24 h expiry). `runWithWait` opens `GET /copilot/actions/{id}/events` (`action_result` SSE) when a concurrent confirm returns 409 `action_running`, falling back to a thread refetch if the stream drops. Notification inbox and push routing handle `wappi` (with `conversation_id` opening `/wappi?conversationId=...`) and `plan_checkin` kinds.
- **Opus R1 fix pass (`1c14e9c`, `fe8596f`, `dbd4493`):** voice applies device-only `ui_commands` (`set_theme`, `set_language`) on `done` (or when interrupt cuts the answer before `done`) while skipping `navigate`; voice and chat cards gate Confirm and Cancel until `done`; Interrupt cancels only while Wappi is listening for the reply; language undo restores `undefined` ("follow device") via `setState`; mutation errors map `errorCode(error)` to translated `wappi.action.errors.*` reasons; settled watch entries dismiss once the server list updates.
