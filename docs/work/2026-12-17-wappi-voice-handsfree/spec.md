# 2026-12-17 Wappi voice hands-free parity & adaptive VAD (lane M)

Bring Wappi Voice Avatar (`wattprint-expo`) to full UI/UX parity with `wattprint-nextjs` (`VoiceMode` + `VoiceTalk` + `DitherHorizon`) and fix real-room hands-free reliability so continuous conversations auto-stop, recover from noise/empty transcripts, and allow one-tap interrupt or end without repetitive manual button presses.

1. **Adaptive client-side VAD (`createSpeechDetector` in `src/features/copilot/voice/live-speech.ts`)**
   - Replaces fixed `-42 dBFS` check and static `speechEnd` with a stateful `createSpeechDetector()` tuned for Expo Android `AudioRecorder` peak dBFS polling at `50 ms`.
   - Calibrates ambient noise floor during the first `200 ms` using the minimum valid sample (`> -160` and `<= -24 dBFS`), clamped to `[-65, -26]` dBFS, setting `speechThreshold = clamp(floor + 10, -42, -18)` and `quietThreshold = speechThreshold - 5` (tracked with a `shortcut:` comment for Pixel 8a room calibration).
   - Requires `3` consecutive ticks (`150 ms`) above `speechThreshold` before engaging speech and updating `lastSpeechAt`, preventing coughs/clicks from submitting noise or suppressing the `15_000 ms` no-speech discard; maintains speech down to `quietThreshold` once active.
   - Preserves `700 ms` silence auto-submit, `15_000 ms` no-speech discard, and `30_000 ms` hard turn cap, and outputs a smoothed normalized loudness `level` (`0..1`) for avatar/field visuals.

2. **Hardened audio & lifecycle (`src/features/copilot/voice/audio.ts`, `use-voice-task.ts`)**
   - Uses `audioSource: 'voice_recognition'` in `recordingOptions` and `50 ms` recorder status polling.
   - Extracts `ensureRecordingPermission(signal)` so hands-free asks permission once per session rather than on every turn; `recordAudio(signal, sample, onStart, options?)` accepts `{ permissionChecked?: boolean }` while leaving chat dictation (`use-chat-voice.ts`) unchanged.
   - Updates `playSource` to reject with `VoiceError('failed')` if playback remains paused past a `2.5 s` grace period after playback has started (`!status.playing && !status.isBuffering && !status.didJustFinish`), preventing `speaking` from hanging on external audio-focus loss while tolerating transient pauses and keeping sync test stubs working.
   - Adds optional `onBackground?: () => void` to `useVoiceTask().run` so `AppState` `'background'` aborts cleanly while allowing hands-free sessions to mark `waiting = true` for one-tap resume.

3. **Resilient hands-free loop & session controls (`src/features/copilot/voice/use-voice-session.ts`)**
   - Runs `ensureRecordingPermission` once on `listen()`, drives `level` `SharedValue<number>` for UI-thread animation, adds a `350 ms` post-TTS echo cooldown (bypassed when `interrupt()` was pressed), and automatically resumes listening on up to `3` consecutive `'empty'` STT turns before surfacing `'empty'` error feedback.
   - Exposes Next.js-parity controls: `toggle()` (stage/primary pill handler across `idle`, `starting`/`listening`, `thinking`, `speaking`), `stop` (aborts active turn/playback while keeping the user on the Voice screen, wired to `endSession` on `VoiceMode`), `waiting`, `issue`, `mood`, and `level`.

4. **Next.js-parity UI/UX (`voice-stage-field.tsx`, `voice-mode.tsx`, `voice-conversation.tsx`, `voice-screen.tsx`, `wappi.{en,vi}.json`, `jest.setup.ts`)**
   - Adds `src/screens/wappi/components/voice-stage-field.tsx`: Skia 8x8 Bayer ordered-dither light field under the avatar rendered with semantic tokens `--primary` and `--primary-strong` (`useCSSVariable` + `asCssColor`), driven on the UI thread by `level` and phase (`listening`/`speaking` wave crest, `thinking` scanner sweep, `idle` dormant, `useReducedMotion()` static fallback, `Skia.PictureRecorder` safety guard).
   - Updates `VoiceMode` (`src/screens/wappi/components/voice-mode.tsx`) for a clean hint-free mobile layout: upper centered tappable stage (`VoiceStageField` + `WappiAvatar` `240`/`136` bobbing on `level`, `MOODS.failed` on `issue`), bounded auto-scrolling caption `ScrollView` (`max-h-40`) that highlights the live spoken chunk from `createSpeechQueue` -> `useVoiceSession` (`spokenChunk`) and lets users scroll freely, and lower thumb-anchored controls holding the morphing primary pill (`Talk` / `Talk again` -> 350 ms delayed `Starting` -> `Send` -> `Thinking` -> `Interrupt` / error recovery), slide-in `48x48` `End` (`CloseIcon`) button while active, and error `<Banner>` (`DetailHeader` owns `"Back to the chat"` navigation).
   - Updates `VoiceConversation` to auto-start once on focus when `online && hasWappiConsent(consents.data)` (without opening `ConsentSheet` unprompted), and wire `toggle`, `spokenChunk`, and `endSession`.
   - Syncs `wappi.en.json` and `wappi.vi.json` (`title`, `back`, `labels.*`) with `wattprint-nextjs` while keeping `wappi.voice.starting` intact for `recording-bar.tsx`; adds `cancelAnimation: jest.fn()` to `jest.setup.ts`.

## Areas of concern

- **Adaptive VAD bounds & sentinel filtering:** verify `-160 dBFS` dummy samples before hardware stream start do not drag `floor` down to `-65`, 3-tick onset ignores single transient spikes, and hysteresis (`5 dB`) still allows `700 ms` silence detection when ambient noise rises slowly.
- **External audio focus pause vs buffering vs sync stubs:** verify `playSource` only treats non-buffering pauses after `startedPlaying === true` as interruptions, so initial load/buffering and synchronous test stubs (`playing` then `didJustFinish`) never false-fail.
- **Empty transcript retry cap & echo cooldown:** verify `empty` retries reset on any non-empty transcript or new `listen()` call, and hitting 3 consecutive empties breaks out to `idle` + `'empty'` error cleanly rather than spinning forever.
- **Skia Bayer worklet & Jest/Uniwind guards:** verify zero hardcoded hex/`rgb(` literals violate `tests/guards/design-guard.test.ts`, Skia mocks without `PictureRecorder` in routes/tests fall back safely, and Reanimated worklets/shared values clean up on unmount or `idle` (`cancelAnimation`).
- **Auto-start & focus safety:** verify `VoiceConversation` auto-starts at most once per mount when consented + online, never auto-opens `ConsentSheet`, recovers cleanly after pressing `End` (`X`), and pauses to `waiting` when backgrounded.

Out of scope: Wappi actionable AI-agent tool execution (covered by parallel Claude Opus brainstorm deliverable), backend STT/TTS/copilot changes, native full-duplex WebRTC/AEC dependencies.
