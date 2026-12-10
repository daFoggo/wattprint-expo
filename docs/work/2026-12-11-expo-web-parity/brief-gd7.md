Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/data-fetching.md, docs/design-system.md, docs/components.md and obey them. Test first for new
logic, kebab-case, tokens only, every string in en and vi, smallest complete change. Do not commit. Do not ask
questions: decide, and record the reason in your report.

Read docs/work/2026-12-11-expo-web-parity/spec.md (section 4 Wappi rows, section 2, and the audio rows), plan.md row 7,
ux.md (section 1, section 5.12 and the decision near line 56) and decisions.md. The real contract is
../wattprint-fastapi/docs/course/soa/api/openapi-copilot.json; the web behaviour is
../wattprint-nextjs/apps/dashboard/features/copilot (voice.ts, live-speech.ts, components/voice-mode.tsx and their
tests), both read-only. Never guess a field.

You are the only worker in this working tree. Finish with pnpm format:check && pnpm check green. Metro on 11094 and the
emulator belong to the coordinator: do not start, stop or drive them, and do not run a Gradle build (the coordinator
rebuilds the native app after you report).

Your stage: GĐ 7, Wappi voice.
- Install `npx expo install expo-audio` (check the installed typings in node_modules before using any API). Add its
  config plugin with an honest microphone permission text; no background recording or playback. android/ is generated:
  say in your report whether a prebuild is needed.
- Composer: record a question (POST /copilot/voice/transcribe, raw audio body through createApiClient's raw body mode,
  lang query, size limit as the web's MAX_AUDIO). The recorder writes m4a (mp4/AAC), which the backend reads: no WAV
  conversion. RecordingBar per ux.md. Permission refused and 429/503/413 answers show their own message.
- Each stored answer has a "read" button (GET /copilot/messages/{id}/speech, MP3, with the bearer token: expo-audio
  sources take headers; refresh an expired token the same way the app does elsewhere). Only one thing plays at a time.
- Hands-free screen (tabs)/wappi header icon -> /wappi/voice (VoiceMode): states listening/thinking/speaking, 700 ms of
  silence ends the turn (recorder metering), 15 s without speech stops and shows "tap to talk again", answers are read
  sentence by sentence while streaming (copy cutSpeech and the in-order queue from live-speech.ts; POST
  /copilot/voice/speak per chunk, max 1500 characters; play the files in order, delete them after). If no sound was
  heard, fall back to reading the stored answer. Leaving the screen, a home switch or logout stops recording, playback
  and requests.
- Only the existing "wappi" consent; no separate voice switch. A demo guest may use voice (spec section 2).
- Personal-data blocking applies to a transcribed question exactly as to a typed one.
Pure logic (sentence cutting, queue order, silence detection) is tested directly; mock only the expo-audio boundary.
Own: src/features/copilot, src/screens/wappi, the wappi routes, app config plugin entry.
