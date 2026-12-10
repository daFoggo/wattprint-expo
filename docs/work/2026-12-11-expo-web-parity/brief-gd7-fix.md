Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/data-fetching.md and obey them. Test first for new logic, kebab-case, tokens only, every
string in en and vi, smallest complete change. Do not commit. Do not ask questions: decide, and record the reason.

You are the only worker in this working tree. Stage 7 (brief-gd7.md in this folder, Wappi voice) is implemented and
uncommitted. Fix every item, each with a test that fails first where it carries logic, in every place the same pattern
occurs. Finish with pnpm format:check && pnpm check green. Metro, the emulator and Gradle belong to the coordinator.

1. src/features/copilot/hooks/use-voice-task.ts: the task is aborted when AppState becomes `background`. On Android the
   microphone permission dialog pauses the activity, so React Native reports `background` and the first tap on record
   (and the first "Tap to talk") silently does nothing. Do not abort while the permission request is in flight; still
   stop recording, playback and requests when the user really leaves the app. Test fires AppState during the request.
2. components/recording-bar.tsx: the finish button shows CloseIcon (looks like cancel). Use the stop icon.
3. features/copilot/voice.ts holds HTTP calls and a Zod schema: move the calls to api.ts and the schema to schemas.ts.
   Test wrong content type, empty body, and 413/429/503 mapped to their messages.
4. screens/wappi/voice.tsx has no test. Add screen tests, mocking only the expo-audio and HTTP boundaries: a transcript
   with personal data is blocked and never sent; when no sound was heard the stored answer is read; a 15 s silent
   discard shows "Tap to talk again". Cover the composer transcript path in the workspace too.
5. use-voice-task.ts: `run` returns without calling onFinish when the screen is not focused, leaving the bar stuck on
   "Opening the microphone…". Call onFinish there.
6. features/copilot/privacy.ts: if the optional `labels` parameter and `wappi.privacy.labels.*` keys now have no
   caller, delete them (or restore privacy.ts to HEAD if the change was not needed).
7. voice.tsx: setWaiting(true) runs after every turn, so after an error or a blocked transcript the idle button reads
   "Tap to talk again". Set it only for the 15 s silent discard.
