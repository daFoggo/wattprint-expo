Repo: D:\Dev_Projects\project-wattprint\wattprint-fastapi (edit only this repo). Read its CLAUDE.md/AGENTS.md, rules and
sdlc.json first and obey them: tests first for new logic, no secrets in tracked files, simplest change that fully works.
Do not commit, do not push. Do not ask questions: decide and note the reason in your report.

Task 1: envoy/envoy.yaml cuts POST /api/v1/copilot/voice/speak at 30 s (it streams MP3 for up to 1500 characters). Give it
the same stream route as /copilot/messages/{id}/speech.

Task 2: phone notifications in services/notification. Read
D:\Dev_Projects\project-wattprint\wattprint-expo\docs\work\2026-12-11-expo-web-parity\decisions.md, D1 and D2: that API
contract is fixed, the mobile app is built against it in parallel. In short: device-token table and endpoints, a `push`
channel next to `email` (Alembic migration, widen the channel CHECK), an FCM HTTP v1 sender configured by env
(service-account file path and project id) that is simply off when unset, invalid/unregistered tokens are deleted, every
event that now creates an email also creates a push for users with a device (same preference switches; email consent
gates only email), read state, extended GET /notifications (one row per event, rows also visible when there is no email
consent and no device), account erase removes device tokens and the rows. Record outbound calls to FCM the way the
service records other outbound data. Update OpenAPI export, .env.example, compose files and docs that describe the
service.

Done means: the repo's verify command from sdlc.json passes (start docker services it needs), and you report each command
with its real result, the files changed, and every decision you made.
