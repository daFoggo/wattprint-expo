Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/client-state.md, docs/data-fetching.md and obey them. Test first for new logic, kebab-case,
every string in en and vi, smallest complete change. Do not commit. Do not ask questions: decide, and record the reason.

You are the only worker in this working tree. Stage 3b (brief-gd3b.md in this folder, phone notifications) is
implemented and uncommitted. Fix every item, each with a test that fails first where it carries logic, in every place
the same pattern occurs. Finish with pnpm format:check && pnpm check green. Metro, the emulator and Gradle belong to
the coordinator.

1. Privacy (must). src/lib/push-device.ts and src/lib/session.ts: if the server DELETE /notifications/devices fails
   (offline sign-out) or the session expires (handleSessionExpired), the server still links the FCM token to that user,
   and FCM `notification` messages show in the tray without JS. In both cases also delete the device token locally with
   unregisterForNotificationsAsync() from expo-notifications (check the installed typings). Cover offline sign-out and
   session expiry in tests, and make sure the next sign-in registers a fresh token.
2. Sign-out must not look frozen: give the device DELETE a short timeoutMs (about 5 s, request already supports it),
   including any queued PUT it waits for, and update the comment in session.ts.
3. docs/client-state.md sections 1 and 6 are stale: SecureStore now also holds the FCM token key, sign-out on Android
   deletes the device first, push-prompt-store is user scoped, preferences also holds watchPushPrompt. Update them
   (and any other doc or the wattprint-base skill that states the same facts).
4. src/features/notifications/inbox.ts: rows in the older group show only a time; add day and month (existing format
   helpers, Vietnam time).
5. push-inbox.ts: a tapped notification waits for POST /read before navigating; navigate at once (or cap the read with
   a short timeout) while keeping the 404 cross-account block.
6. screens/notifications/index.tsx: initialExpandedId only seeds useState, so a second tray tap on an open list does
   not expand the new item.
7. stores/push-prompt-store.ts: `reset` duplicates `dismiss`; use set(getInitialState()) as client-state.md says, or
   keep one of the two.
