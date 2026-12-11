Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/data-fetching.md, docs/design-system.md, docs/components.md, docs/client-state.md and obey
them. Test first for new logic, kebab-case, tokens only, every string in en and vi, smallest complete change. Do not
commit. Do not ask questions: decide, and record the reason in your report.

Read docs/work/2026-12-11-expo-web-parity/spec.md (rows N1 to N4 and the notification rows of section 4), plan.md row
3b, decisions.md (D1, D2, D4), ux.md (section 1, the navigation table, section 4 "Xin quyền thông báo", screen 5.2 and
the header BellButton). The contract is ../wattprint-fastapi/docs/course/soa/api/openapi-notification.json and the
backend code in ../wattprint-fastapi (commit c86cb0c, read-only). Never guess a field.

You are the only worker in this working tree. Finish with pnpm format:check && pnpm check green. Metro on 11094, the
emulator and Gradle belong to the coordinator: do not start, stop or drive them.

Your stage: GĐ 3b, phone notifications in the app.
- `npx expo install expo-notifications` (read the installed typings before using any API). Config plugin and
  `android.googleServicesFile` in app config pointing at the gitignored google-services.json at the repo root; the
  config must still evaluate (tests, CI, expo-doctor) when that file is absent. Never print or copy the file's content.
- Permission flow exactly as ux.md section 4 (the sheet after the first saved watch has a call-site comment in the
  alerts feature), "Trên máy này" row in notification settings, 30 day "Để sau" in the preferences store.
- Register with the device FCM token (PUT /notifications/devices) after permission/sign-in and on token change;
  DELETE it before tokens are cleared on sign-out and account deletion (N4). A demo guest never asks or registers.
- Receiving: foreground presentation, Android channel, tap on a tray notification (app closed, background,
  foreground) opens the screen for `target` and marks `notification_id` read; refresh the list when one arrives.
  Targets come from untrusted data: allow only the known values.
- Notification list screen /notifications (5.2) with read, read all, pull to refresh, permission banner, empty and
  guest states; BellButton with unread dot in the tab headers.
Mock only the expo-notifications boundary in tests. Do not run `eas` anything or create credentials.

A previous worker ran out of quota partway through. Its uncommitted changes are in the working tree (git status). Check them against this brief, keep what is right, fix what is not, and finish the stage.
