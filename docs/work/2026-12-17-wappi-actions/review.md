# T5 Expo voice confirmation: review and verification record

Date: 2026-12-18. Commit: `3da9bb7`. Process: sdlc lane L (several modules, a data-writing flow), ponytail full,
superpowers test-driven-development (failing test seen first), systematic-debugging, verification-before-completion.
No R1 reviewer round was run on this change (owner stopped device work; see "Not done").

## Result of checks

- `pnpm format:check && pnpm check` on the final tree: lint 0 warnings, typecheck clean,
  228 suites / 1711 tests passed.
- Failing-first evidence: `confirm-by-voice` (module missing), `classifyReply` and `verdictSchema`
  (not a function), speech detector `waitMs`/`maxTurnMs` options (undefined), `useActionRunner`
  (not a function), links key `alerts` (enum rejected it).

## Device and live checks

| Check | Result | Evidence or reason |
| --- | --- | --- |
| Dev build installed, Metro bundled, app opens | PASS | Android bundled 4176 modules |
| Login with seeded owner `refit.house2@...` | NOT RUN | Only Gboard (Vietnamese Telex) on the phone mangled typed email; owner banned typing credentials and keyboard changes |
| Demo (guest) session on phone | PASS (opens) | Home "REFIT House 2", avatar "KH", viewer, read-only |
| Spoken request -> card -> "xac nhan" -> watch in Alerts | NOT RUN | Needs a writer account; guest is a viewer |
| Cases in `voice-reply-cases.md`, accuracy, latency (real STT) | NOT RUN | Needs real microphone on the phone and a writer account |
| Backchannel and noise (VAD) on device | NOT RUN | Same |
| Screenshots light/dark x vi/en | NOT RUN | Same |
| TalkBack | NOT RUN | Code has labelled buttons and a polite live region; not heard on a device |
| Emulator | NOT RUN | Started by mistake during an interrupted command, shut down, nothing installed |

Backend classifier numbers (from T5b, not re-measured here): 19/19 eval, 0 false confirms, p50 about 2 s.

## Incidents

- A throwaway Keycloak user (`voice.tester`) was created before the owner rule arrived. Deleted; query returned an empty list.
- Blind keyevents twice landed in Android Settings (Display over other apps). The dev app's overlay permission reads `default`
  (unchanged). No other setting was changed. All screenshots with autofill chips or real emails were deleted.
- No setting on the owner's phone changed except `adb reverse` ports and `svc power stayon usb` (screen stays on while plugged).

## Finding: viewer asks Wappi to set an alert

With `actions_v1` the server removes write tools for a viewer (`offered` in `copilot_service/services/actions.py`), so the
model has no proposal tool. Nothing in the prompt tells it the account is view-only; the only message is the tool error at
`actions.py:206`, reachable only if a write tool is called. Result: the answer depends on the model and may not say
"view-only account". Expo shows whatever text arrives, so no client fix is possible. Needs a backend change (system prompt line
for `read_only` plus a test), plus a link to what the viewer can do. Handed to the coordinator.

## Not done

- R1 review round, live write flow and real-mic checks (reasons above).
- `ui_commands` (theme, language) are not applied in voice.
- Audio-focus and call interruption not tested.

## Device checks and follow-ups (2026-12-18)

- `6a7dfa8`: ActionCard and spoken question show `preview.repeat`; tolerant of a missing field.
- Voice caption: one size and weight for caption and status; the spoken chunk differs by colour only; fixed caption height (`h-40`). Test in `voice-mode.test.tsx`. `shortcut:` colour switches at once (nested Text cannot animate; Uniwind Pro not installed).
- Device (Pixel 8a, owner's logged-in account): NOT RUN: ActionCard flow (Telex keyboard blocks typing), voice confirm, voice-reply-cases, VAD noise, latency (room noise; PC speaker not picked up; PC has English voices only), light/dark x vi/en screenshots, TalkBack (phone setting).
- Seen: voice opened with "Hello." auto-turn; reply said "confirm on the card" but a savings-plan widget arrived with no action card (backend/prompt). Nothing created or confirmed; my one conversation deleted.
- Original settings: theme Sáng (Light), language Tiếng Việt. Language was switched to English for one session and restored.
