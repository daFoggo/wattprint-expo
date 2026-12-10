Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/data-fetching.md, docs/design-system.md, docs/components.md, docs/performance.md and obey
them. Test first for new logic, kebab-case, tokens only, every string in en and vi, smallest complete change. Do not
commit. Do not ask questions: decide, and record the reason in your report.

You are the only worker in this working tree. Stage 6 (brief-gd6.md in this folder, Wappi text chat) is implemented and
uncommitted. Fix every item below, each with a test that fails first where it carries logic, in every place the same
pattern occurs. Finish with pnpm format:check && pnpm check green. Metro and the emulator belong to the coordinator.

The coordinator already fixed on the emulator (keep these): sheet body padding in src/screens/wappi/conversation-sheet.tsx,
`self-start` on the steps and "sent out" buttons in chat-thread.tsx, and KeyboardAvoidingView back to
behavior="padding" in workspace.tsx (Android is edge-to-edge, so Platform.OS === 'ios' left the composer under the
keyboard).

1. Pin the keyboard fix: a test that fails if the Wappi KeyboardAvoidingView loses behavior="padding" on Android.
2. src/features/copilot/hooks/use-chat.ts: updateRating changes only turn.answer and the query cache, not
   turn.previous. After a failed or stopped turn, rating an earlier answer shows nothing and a second tap does not clear
   it. Prefer rendering stored rows plus the turn rows not yet stored over keeping a second copy.
3. Add tests: stop mid-stream then send the next question (stopped answer stays, no duplicate rows after refetch), and
   rating an earlier answer after an error.
4. src/screens/wappi/workspace.tsx: renderItem is a new closure every render, so every FlashList row (charts included)
   re-renders on every token. Keep renderItem stable and pass the changing values through extraData, or memoize rows.
5. src/features/copilot/components/widget-view.tsx: the links label special case for /stats/peers and /stats/standby
   serves a shape the backend never sends (copilot_service/services/chat.py LINKS: /dashboard/devices|bill|statistics|
   settings). Remove it and test /dashboard/statistics -> /stats.
6. widget-view.tsx compare chart x labels show 12-05; format them for the locale with VN_TIMEZONE (use the existing
   format helpers).
7. widget-charts.tsx: a `chart` widget of type bar with values [] gives a NaN target; send it to the table branch.
8. widget-view.tsx and widget-charts.tsx: use useMappingHelper for mapped children inside list rows, as chat-thread.tsx.
9. ux.md 5.12 lists copy ("chép") in the answer action row. Add it with expo-clipboard (`npx expo install
   expo-clipboard`), with a snackbar or short confirmation like the rest of the app. The coordinator rebuilds the native
   app.
10. Seen on the emulator: the "Điện theo thiết bị" donut widget has 7 slices but 4 colours, so colours repeat and the
    legend is ambiguous. Show the top 3 devices plus one "N other devices" slice, the same way
    src/screens/now/live-power-card.tsx does (extract shared logic only if both features need it, per
    docs/architecture.md). A slice the API already calls "Khác" (unassigned energy) is not a device and must not be
    folded into the device count; keep it as its own slice with its own colour.
