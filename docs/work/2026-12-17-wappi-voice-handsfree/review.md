# Review — 2026-12-17 Wappi Voice Hands-Free Parity & Adaptive VAD

- **Lane:** M (1 full R1 + up to 2 scoped follow-ups)
- **Repo:** `wattprint-expo`
- **Base (`<base>`):** `ce7ade1ae8fcc8ca0505fc7a3b80316fbdbd3bb1`
- **Spec:** [spec.md](spec.md)

## R1 (full, Claude Opus `ctx_66f64bd3eee7` / `task_0b866bac657a`)

- **R1 Snapshot:** `8f6660c20fc321ad9a04b81d64790c6dd51eaeb5`

```text
# R1 full review: Change #2, Wappi voice hands-free parity and adaptive VAD

Base ce7ade1ae8fcc8ca0505fc7a3b80316fbdbd3bb1, uncommitted working tree (snapshot 8f6660c2). Reviewer: Claude Opus, fresh context, read-only.

## What this change does:

It replaces the fixed -42 dBFS end-of-speech check with createSpeechDetector. The detector learns the room's noise floor in the first 200 ms, needs 3 loud ticks in a row before it counts speech, and keeps speech open down to a threshold 5 dB lower. It also outputs a 0..1 level for the visuals. The recorder now uses the Android voice_recognition source and polls every 50 ms. Mic permission is asked once per session, and playback rejects when it is paused from outside. The hands-free loop gains a 350 ms echo cooldown, up to 3 retries on empty transcripts, a level SharedValue, a toggle() handler, and waiting on background. The Voice screen is rebuilt to match the web VoiceTalk: a Skia Bayer-dither stage, a morphing pill, a slide-in End button, auto-start on focus, and new en/vi labels.

## Must fix

None.

## Should fix

1. Accepting consent starts the session twice, and on first run one "Deny" counts as two. src/screens/wappi/components/voice-conversation.tsx:32-38 with src/features/privacy/components/consent-sheet.tsx:55-57 and src/features/privacy/hooks/use-privacy-actions.ts:14-17.
   - Flow: an unconsented user taps Talk and then Accept. The hook-level onSuccess writes the granted consent into the cache, and the mutate-level onSuccess calls accept() → listen() (session #1).
   - The re-render flips consented to true. The focus-effect callback changes identity and runs again. autoStarted.current is still false because the screen never auto-started, so it calls listen() again (session #2). run() aborts #1 while #1 waits in requestRecordingPermissionsAsync.
   - The two permission requests are both in flight. expo-modules-core PermissionsService.delegateRequestToActivity queues the second one and calls requestPermissions again after the first returns. A first-time user who taps Deny gets the system dialog a second time. On Android 11 and later, two denials make the denial permanent, so one deliberate tap can lock the mic until the user changes it in Settings.
   - The same effect also opens the mic later without a tap. A user who opened the screen offline is auto-started when connectivity returns, minutes later.
   - Fix: mark autoStarted.current = true on any manual start (handleToggle, the accept path) and when the focus effect first runs with settled consents, so the effect starts a session only on focus.
   - Add a route test: unconsented, Talk → Accept. It should assert requestRecordingPermissionsAsync is called once and one recording starts.

2. Interrupt stops the voice but does not resume listening until the whole answer has finished streaming. src/features/copilot/voice/use-voice-session.ts:93-125.
   - interrupt() aborts only the speech controller. The for await over streamChat checks only the session signal, so it keeps reading tokens until done. Only then do playback.end() → return → coolDownAfterSpeak = false → listen run.
   - With a tool-using answer still streaming, the user taps Interrupt and hears silence. The pill still reads "Interrupt" because the phase stays speaking, and a second tap does nothing. The mic reopens only when generation ends, which can take many seconds.
   - The web version (voice-session.ts:463-469) calls stopOutput() and then listen() at once, and lets the chat send finish in the background. The spec (item 3, "Areas of concern") claims the same one-tap behaviour.
   - The new test waits 350 ms echo cooldown … or resumes at once when interrupted (tests/routes/voice.test.tsx:307-345) interrupts only after the stream is fully consumed, so it does not catch this.
   - The structure predates this change, but the change's stated goal depends on it.
   - Fix: when interrupted.current is set, stop awaiting the stream. Drain the rest in the background so meta/done still update the thread store and invalidate the queries; do not cancel it, or the turn may not be saved. Then return. Add a route test that interrupts mid-stream.

## Minor

1. playSource turns every outside pause into a failure, including the short ones expo-audio would resume. src/features/copilot/voice/audio.ts:153-155.
   - expo-audio 58 pauses players on AUDIOFOCUS_LOSS_TRANSIENT (incoming ringtone, alarm, Assistant) and resumes them on AUDIOFOCUS_GAIN (AudioModule.kt:107-160).
   - Now the queue catches the rejection and silently aborts the rest of the answer (live-speech.ts:63-65). The loop then reopens the mic 350 ms later, while the phone is still ringing.
   - Notification chimes are not affected: Android O+ ducks them automatically, because expo does not set setWillPauseWhenDucked.
   - End-of-playback and buffering are safe: BaseAudioPlayer.onIsPlayingChanged suppresses playing:false at ENDED and BUFFERING.
   - Fix: reject only if the player stays paused past a short grace period, for example 2-3 s. A playing update clears the timer.
2. The noise floor is the mean of about 4 samples, so quiet speech at turn start pushes the threshold above itself. src/features/copilot/voice/live-speech.ts:121-131.
   - Samples between -40 and -24 dBFS pass the ambient cap. In the hands-free loop users often reply right after the cooldown. A soft first syllable at about -30 lifts the floor to about -35, which puts speechThreshold at about -25. That same speaker never reaches onset, and the turn is discarded at 15 s.
   - The shortcut comment covers tuning the margins, not the estimator. Using the minimum (or the lowest two) of the calibration samples makes the floor robust to one loud sample.
3. During the 350 ms echo cooldown the phase is still speaking. use-voice-session.ts:163-167.
   - The pill reads "Interrupt", but a tap is a no-op because speaking.current is null. The tap also leaves interrupted.current = true until the next speakTurn resets it.
   - Fix: set starting before the cooldown, or make the cooldown part of starting.
4. The stage field rebuilds a whole SkPicture on the UI thread every frame. src/screens/wappi/components/voice-stage-field.tsx:28-95,126-131.
   - Each frame runs up to 44×44 = 1,936 XYWHRect + drawRect JSI calls, plus two Paint and one PictureRecorder allocations, while the clock animates.
   - Frame cost and GC churn are not measured on the Pixel 8a.
   - A RuntimeEffect shader would do the same ordered dither on the GPU with no per-frame allocations.
5. The stage Pressable is a second button labelled "Wappi" (wappi.name). src/screens/wappi/components/voice-mode.tsx:131-143.
   - It runs the same action as the pill, but its label does not say what it does. TalkBack users hear two controls for one action.
   - The web marks the visual role="img" and keeps the action on the button. Give the stage importantForAccessibility="no-hide-descendants" (it is still tappable), or give it the pill's label.

One more Minor finding is not listed (it is over the cap). The spec says the hook exposes endSession(), but the hook returns stop and only the prop is named endSession.

## Verdict:

fix Should 1 (double start / double permission prompt after consent) and Should 2 (Interrupt waits for the stream to finish).

## Declined to judge:

- Whether the dBFS constants (-24 cap, +10 margin, 5 dB hysteresis, [-42, -18] clamp) suit the Pixel 8a's voice_recognition meter. This needs a real-room measurement; the shortcut: comment marks it.
- Whether the web-parity "Talk" label during a fast starting (under 350 ms) is right. Tapping it ends the session. This matches the web's VoiceTalk toggle, so I treated it as an intended parity choice.

## Not checked:

- Not run on a device (Pixel 8a or any Android): no live mic, no VAD in a real room, no TTS echo, no audio-focus or phone-call interruption, no Skia frame time, no light/dark or en/vi screenshots.
- A possible race on background, reasoned from the code only: expo pauses the recorder or player in OnActivityEntersBackground, and the 50 ms poll or a status event may reach JS before the AppState event. The user would then see a "failed" error instead of "Talk again".
- Full pnpm check did not run. What ran:
  - jest src/features/copilot/voice src/screens/wappi tests/routes/voice.test.tsx tests/guards: 22 suites, 400 tests, all passed.
  - tsc --noEmit: clean.
  - eslint --max-warnings 0 on src/features/copilot/voice, src/screens/wappi, tests/routes/voice.test.tsx and jest.setup.ts: clean.
- Verified by reading native source in node_modules: expo-audio 58.0.12 Android AudioPlayer.kt, BaseAudioPlayer.kt and AudioModule.kt, and expo-modules-core PermissionsService.kt.
- src/components/ui/** is vendored and was not reviewed.

## Counts: must=0 should=2 minor=5
```

### Rulings on R1

- **Should 1:** Accepted and fixed (`src/screens/wappi/components/voice-conversation.tsx`). Any manual start (`handleToggle` / `ConsentSheet` `accept={startSession}`) or initial settled focus marks `autoStarted.current = true`, and `useFocusEffect` waits until `!consents.isPending`. Route test added in `tests/routes/voice.test.tsx`.
- **Should 2:** Accepted and fixed (`src/features/copilot/voice/use-voice-session.ts`). `speakTurn` races `events[Symbol.asyncIterator]().next()` against interrupt abort, hands remaining events to a background drain helper so `conversation.current` and queries still update when `done` arrives, and returns immediately so the mic reopens without waiting for stream completion. Route test added in `tests/routes/voice.test.tsx`.
- **Minor 1:** Accepted and fixed (`src/features/copilot/voice/audio.ts`). Added a `2_500 ms` grace timer before rejecting an external pause in `playSource`, cleared on resumed playback or settlement. Unit tests added in `src/features/copilot/voice/__tests__/audio.test.ts`.
- **Minor 2:** Accepted and fixed (`src/features/copilot/voice/live-speech.ts`). Switched calibration floor estimator from mean to minimum sample during the `200 ms` window. Unit test added in `src/features/copilot/voice/__tests__/live-speech.test.ts`.
- **Minor 3:** Accepted and fixed (`src/features/copilot/voice/use-voice-session.ts`). Set `starting` before awaiting the `350 ms` echo cooldown so `Interrupt` never lingers while speaking has ended.
- **Minor 4:** Deferred and recorded in `docs/debt.md`. Per-frame `SkPicture` allocations vs a Skia `RuntimeEffect` shader require frame-timing measurements on the Pixel 8a before optimizing.
- **Minor 5:** Accepted and fixed (`src/screens/wappi/components/voice-mode.tsx`). Hidden the tappable stage container from TalkBack (`accessible={false} importantForAccessibility="no-hide-descendants"`) so TalkBack exposes one clear button for the action; removed the unused `wappi.name` translation key from `wappi.en.json` and `wappi.vi.json`.
- **Unlisted spec wording note:** Accepted and aligned `docs/work/2026-12-17-wappi-voice-handsfree/spec.md` (`stop` returned by `useVoiceSession`, wired to `endSession`).

## R2 (scoped, Claude Opus `ctx_4319599dfe2c` / `task_9f831681e11c`)

- **R2 Snapshot:** `315604520d00d454845d239576ab9dbf7d881af9`

```text
# R2 scoped review: Change #2, Wappi voice fixes

Scope: fix diff from R1 snapshot 8f6660c2 to the working tree (package snapshot 315604520d). Reviewer: Claude Opus, fresh context, read-only.

## What this fix does:

- Consent and auto-start. Any manual start (the pill or consent Accept) now marks autoStarted. The focus effect waits until consents settle, then auto-starts once at most.
- Interrupt. It no longer waits for the SSE stream. nextOrInterrupt races each iterator.next() against the speech abort. On interrupt the loop returns at once, and drainInterrupted reads the rest of the stream in the background, so meta and done still update the thread store and the queries.
- Playback pauses. playSource rejects only after 2.5 s paused.
- Noise floor. The detector takes the minimum calibration sample instead of the mean.
- Cooldown phase. starting is now set before the 350 ms echo cooldown.
- Stage accessibility. The stage Pressable is hidden from accessibility.
- Spoken chunk. The speech queue passes each spoken chunk up as spokenChunk. VoiceMode shows a bounded ScrollView caption that highlights that chunk and auto-scrolls until the user drags.
- Copy and stage. The hint caption and the wappi.name / wappi.voice.hint keys are removed. The stage grows to 240/136, the pill and × move to the bottom, and the Bayer field gets CELL_PX = 4.5 and a Gaussian core.
- Docs. docs/debt.md defers R1 Minor 4, and the spec wording is fixed.

## R1 findings

1. Should 1, double start on consent accept and delayed offline start: ADDRESSED for the double start. A narrow gap remains (see Minor 4 below).
   - startSession sets autoStarted.current = true before listen(). Both the pill and ConsentSheet accept use it, so when consented flips, the focus effect re-runs and returns early (voice-conversation.tsx:28-39).
   - The new route test accepting consent starts once with a single permission request asserts one requestRecordingPermissionsAsync call and one recording start.
   - Offline with consents already cached: the effect marks autoStarted on first focus and does not start later. That case is fixed.
2. Should 2, Interrupt waits for the SSE stream to finish: ADDRESSED.
   - use-voice-session.ts:165-172: Interrupt resolves 'interrupted' from the speech-abort listener. The turn returns, coolDownAfterSpeak is false, and listening resumes at once.
   - drainInterrupted keeps reading the stream until done or until the session aborts. It applies recordMeta and invalidateDone, and its errors are swallowed, so nothing surfaces after the interrupt.
   - No listener leak: every non-early nextOrInterrupt removes its listener when pending settles. Its { once: true } covers the abort path.
   - No unhandled rejection: a rejection handler is attached to pending in the normal branch, and drainInterrupted awaits it inside try.
   - The new route test interrupts while the stream is still open and asserts the second recording starts before done.
3. Minor 1, pause grace: ADDRESSED.
   - audio.ts: the timer is armed once on a non-buffering pause after playback has started. A playing update clears it, and so do finish (didJustFinish, error) and abort.
   - The test covers both cases: a 1 s pause that resumes, and a pause that is still paused at 2.5 s.
4. Minor 2, minimum floor estimator: ADDRESSED as R1 suggested.
   - The test pins a -28 dBFS syllable during calibration.
   - The minimum is just as exposed as the old mean to one low outlier sample. Whether that happens on the Pixel 8a is a hardware question (see Not checked).
5. Minor 3, starting set before the 350 ms cooldown: ADDRESSED.
   - A tap during the cooldown no longer hits a no-op Interrupt, and interrupted.current no longer leaks.
   - The fix makes an existing label problem more visible (see Minor 1 below).
6. Minor 4, VoiceStageField per-frame SkPicture: deferred accurately.
   - The docs/debt.md entry names the file, the cost, the device and the build type (release), the trigger (dropped frames), the remedy (RuntimeEffect) and the review record.
7. Minor 5, hidden second "Wappi" button: ADDRESSED.
   - The stage has accessible={false} and importantForAccessibility="no-hide-descendants" and stays tappable.
   - The wappi.name key is removed from en and vi, and nothing else uses it (grep).
8. Spec wording (endSession): ADDRESSED.
   - Spec item 3 now says stop is wired to endSession on VoiceMode.
   - Spec items 1, 2 and 4 now match the minimum estimator, the 2.5 s grace and the hint-free layout.

The UI/UX follow-ups were checked against the diff:

- Hint and keys. The hint is gone from VoiceMode, and both keys are gone from both locales. The i18n parity guard passes.
- Layout. Stage 240/136. Controls sit in a bottom items-center gap-3 block under justify-between pb-8, as the spec describes.
- Field. CELL_PX = 4.5 on STEP_PX = 5, with radial = exp(-2.2·d²).
- Spoken chunk.
  - The chunk is passed through createSpeechQueue → answer-playback (() => started(chunk)) → setSpokenChunk.
  - playFull passes undefined, which clears the highlight.
  - Chunks are trimmed slices of the streamed text, so line.indexOf(chunk) matches during streaming.
  - If the saved done text differs from the tokens, it falls back to plain text, which is safe.

## New breakage in the fix

### Must fix

None.

### Should fix

None.

### Minor

1. For about 350 ms at every hands-free turn boundary, the pill shows a filled "Talk", and a tap on it ends the session. use-voice-session.ts:235-242 with voice-mode.tsx:41-49,149.
   - starting is set before the 350 ms cooldown, and SLOW_START_MS is also 350 ms. After every answer the pill shows primary "Talk" with the record icon for the whole cooldown, then "Starting…", then "Send".
   - A tap there calls toggle() → voice.stop() and ends the session.
   - Before the fix, this window was only the recorder start-up time. Now it covers the moment a user taps a late "Interrupt" as the answer ends. That tap ends the session instead of resuming.
   - Fix: show "Starting…" or the outline style for in-loop restarts, so the "Talk" look appears only on the session's first start.
2. Auto-scroll stays off for the rest of the session after one drag. voice-mode.tsx:116-122,180-182.
   - userScrolled resets only when line becomes empty. In the hands-free loop, line goes from the old answer straight to the next masked question: setLine('') runs only in listen().
   - After the user drags once, no later answer auto-scrolls or follows the spoken chunk until End and Talk.
   - Fix: also reset userScrolled when a new turn starts, for example when phase becomes thinking.
3. Interrupt still waits for the next SSE event if the speech queue already gave up. use-voice-session.ts:53-62.
   - When a part fails twice, or playback stays paused for more than 2.5 s (the new Minor 1 path), the queue calls speech.abort() without an interrupt. That consumes the once listener while isInterrupted() is false.
   - Later nextOrInterrupt calls attach abort listeners to an already-aborted signal, and those never fire.
   - Phase stays speaking, so the pill reads "Interrupt", but a tap resolves only when the next stream event arrives. During a tool call that can take seconds.
   - Fix: have interrupt() abort a separate per-turn interrupt controller and race against its signal.
4. Remaining gap from R1 Should 1: delayed auto-start after offline. voice-conversation.tsx:35-37.
   - If consents were never cached (a cold start offline, then Wappi, then Voice), the consentsQuery fetch is paused with isPending true. The effect keeps returning early.
   - When connectivity returns, isPending flips and the mic opens without a tap, as long as the screen is still focused.
   - Fix: also mark autoStarted on first focus when !online, or treat fetchStatus === 'paused' as settled.
5. The mid-stream interrupt test does not check what the background drain does. tests/routes/voice.test.tsx:1018-1076.
   - The test enqueues done and closes the stream, but asserts nothing afterwards. A broken drainInterrupted, for example one that no longer calls invalidateDone or recordMeta, would still pass.
   - Fix: add an assertion that the thread or conversations query was invalidated, or that assignNewThread ran, after done.

## Verdict:

ship. Both R1 Should findings are fixed, and no Must or Should finding is new. The five Minor findings above can be fixed in a follow-up or with this change.

## Not checked:

- Not run on a device: no live mic, no room VAD, no audio-focus or call interruption, no Skia frame time, no scroll feel, and no light/dark or en/vi screenshots of the new layout.
- I did not judge whether the minimum-sample floor collapses to the -42 clamp in a noisy room on the Pixel 8a. One low maxAmplitude window (Android 20·log10(amp/32767), read in expo-audio AudioRecorder.kt:72-85) would decide the floor on its own. A real-room measurement must settle this; the old mean had a similar exposure.
- I did not judge whether a background drain running while the next turn's streamChat hits the same conversation is safe on the backend. This matches the web's documented behaviour.
- What ran:
  - jest src/features/copilot/voice src/screens/wappi tests/routes/voice.test.tsx tests/guards: 22 suites, 403 tests, all passed.
  - tsc --noEmit: clean.
  - eslint --max-warnings 0 on src/features/copilot/voice, src/screens/wappi and tests/routes/voice.test.tsx: clean.
- Full pnpm check did not run. Files outside the fix diff were not re-audited.

## Counts: must=0 should=0 minor=5
```

### Post-loop Minor Pass & Final Verification

- **R2 Minor 1:** Fixed in `src/screens/wappi/components/voice-mode.tsx` (`holdTalk = phase === 'starting' && !slowStart && !line`, so in-loop cooldown/restarts display the outline `"Starting"` spinner immediately instead of flashing a filled `"Talk"` pill).
- **R2 Minor 2:** Fixed in `src/screens/wappi/components/voice-mode.tsx` (reset `userScrolled.current = false` when `phase === 'thinking'` starts a new turn).
- **R2 Minor 3:** Fixed in `src/features/copilot/voice/use-voice-session.ts` (`turnInterruptRef` per turn so speech-queue failure aborts never block a user `Interrupt` tap during an open SSE stream).
- **R2 Minor 4:** Fixed in `src/screens/wappi/components/voice-conversation.tsx` (`!online` on initial focus marks `autoStarted.current = true` immediately even when uncached `consentsQuery` is paused offline).
- **R2 Minor 5:** Fixed in `tests/routes/voice.test.tsx` (asserts background drain sets `selectCopilotActiveId` to `'thread-mid'` and invalidates `conversationsQuery(home.id)` after `done`, with `useCopilotThreadStore.getState().reset()` in `beforeEach`).

### Final Verification Scope

All R1 Should/Minor fixes, owner UI refinements, and all 5 R2 post-loop Minor fixes were applied cleanly and formatted prior to running the final repo-wide `pnpm format:check && pnpm check` gate on this exact working tree.

### Final gate result (2026-12-17)

- `pnpm format:check`: exit 0, "All matched files use Prettier code style!".
- `pnpm check` (eslint --max-warnings 0, tsc --noEmit, jest --ci): exit 0, 220 suites and 1613 tests passed.
- Not run: device checks (no adb device attached), Metro not restarted because nothing here needs it.

### Device checks (2026-12-17, Pixel 8a `3C081JEKB17021`, dev build, Metro 11094)

| Check                          | Result                | Evidence                                                                                                                                                                                                                                                                                                                  |
| ------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voice loop end to end          | PASS                  | Listening, then thinking, then a spoken and written Vietnamese answer with the Interrupt button, on the real backend.                                                                                                                                                                                                     |
| VAD floor, quiet room          | PASS                  | 51 samples in 3 s read -46 to -51 dBFS, floor -51, threshold -41, no sample over threshold, no false turn.                                                                                                                                                                                                                |
| VAD floor, noisy room          | FAIL, fixed           | A steady -45 dBFS room gave floor -58 (threshold clamped to -42) because the only calibration sample (155 ms) was the mic warm-up ramp (-160, -58, -51, -46, then -45). Calibration now reads 250 to 600 ms. Re-run with a looping alarm: no false onset for 12 s, then a clean "no speech heard" error with a retry button. |
| Mic release and resume         | PASS                  | Home press stopped the `VOICE_RECOGNITION` recorder (`dumpsys audio` rec stop); returning showed "Nói tiếp" (one-tap resume), no auto-listen in the background.                                                                                                                                                           |
| Incoming call, other-app audio | NOT RUN               | `adb` cannot ring a physical phone or start a second app's audio. Kept in `docs/debt.md`.                                                                                                                                                                                                                                 |
| VoiceStageField frame cost     | PASS (dev build)      | `dumpsys gfxinfo` over 20 s while listening: 916 frames, 34 janky (3.71%), p50 9 ms, p90 15 ms, p99 20 ms, GPU p99 2 ms. Release build not measured; in `docs/debt.md`.                                                                                                                                                   |
| Screenshots, light/dark, vi/en | PASS                  | `screenshots/vi-light-voice.png`, `vi-dark-voice.png`, `en-light-voice.png`, `en-dark-voice.png` (plus `vi-light-listening.png`). Theme and language were switched through Settings and restored (light, vi).                                                                                                              |
| Log check                      | PASS                  | No `E` lines from `ReactNativeJS` during the run.                                                                                                                                                                                                                                                                         |

Fix: `src/features/copilot/voice/live-speech.ts` (`CALIBRATION_START_MS = 250`, `CALIBRATION_MS = 600`); tests moved to the new window plus a regression test built from the measured trace in `__tests__/live-speech.test.ts`.

Final gate after the fix: `pnpm format:check` exit 0; `pnpm check` exit 0 (220 suites, 1614 tests).
