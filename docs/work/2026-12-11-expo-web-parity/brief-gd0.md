Repo: D:\Dev_Projects\project-wattprint\wattprint-expo (edit only this repo; another worker writes ux.md under docs/work,
leave docs/work alone). Read AGENTS.md, CLAUDE.md, .claude/rules/, docs/data-fetching.md, docs/architecture.md,
docs/client-state.md first and obey them: test first, kebab-case, no new dependency, smallest complete change.
Do not commit. Do not ask questions: decide and note the reason in your report.

Stage 0 (foundations) of docs/work/2026-12-11-expo-web-parity/plan.md:
1. src/lib/http.ts (createApiClient): add a way to make a streaming request and raw-body requests with the same token,
   401 refresh and retry-once, onSessionExpired, abort signal and typed errors, but no total timeout for streams. Needed
   by: an SSE chat stream (POST JSON, response text/event-stream), a raw audio upload (POST bytes with a Content-Type), and
   an MP3 response from a POST. Use `expo/fetch` for streaming (read its typings in node_modules first). Existing
   behaviour must not change. Tests for each path, including 401 then refresh, and abort.
2. SSE parser: port wattprint-nextjs/apps/dashboard/features/copilot/stream.ts (read-only reference) to src/lib, without
   the copilot schema (caller passes a parser). Test chunk boundaries splitting an event and a multibyte character.
3. A small date helper for Asia/Ho_Chi_Minh day keys and labels, if none exists in src/lib/format.ts; reuse the ICT logic
   already in src/features/privacy/schemas.ts instead of duplicating it.
4. `pnpm check` prints "A worker process has failed to exit gracefully": find the leaking test with --detectOpenHandles and
   fix it.

Done means: `pnpm format:check && pnpm check` passes with no leak warning. Report commands with real results, files
changed, and the exact new function signatures.
