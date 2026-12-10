Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/, REVIEW.md,
docs/architecture.md, docs/data-fetching.md, docs/design-system.md, docs/components.md and obey them. Test first for new
logic, kebab-case, no new dependency, tokens only, every string in en and vi, smallest complete change. Do not commit.
Do not ask questions: decide, and record the reason in your report.

Read docs/work/2026-12-11-expo-web-parity/spec.md (section 4 rows for your area), docs/work/2026-12-11-expo-web-parity/plan.md, docs/work/2026-12-11-expo-web-parity/ux.md (section 1 and your screens in section 5), and
docs/work/2026-12-11-expo-web-parity/decisions.md. The real contract is the OpenAPI in ../wattprint-fastapi/docs/course/soa/api/ ; the web behaviour is in
../wattprint-nextjs/apps/dashboard (both read-only). Never guess a field. Copy the pattern of src/features/billing
(read schema + mapper, api.ts, queries.ts, hooks, screens in src/screens, thin routes). Replace the mock data of your
area with the real API; no mockResponse left in your area. Use the existing components, including LineChart, BarChart
target, Badge success/warning and usePullRefresh. Screens are designed for a phone, not copied from the web.

You are the only worker in this working tree. The alerts stage (brief-gd3.md) is implemented and uncommitted. Fix
every item below, each with a test that fails first where it carries logic. Fix the pattern, not only the cited line.
Finish with pnpm format:check && pnpm check green. Metro on 11094 and an emulator are in use by the coordinator: do
not start, stop or drive them.

Review findings (R1):
1. Must. The device screen only fetches status=open alerts, so tapping a device_anomaly in the inbox (which marks it
   seen) hides the banner and its feedback buttons. Show it when status !== 'resolved' (the backend sorts unresolved
   first, stop at the first resolved row); the web shows it whatever the status.
2. Must. "Device turns on/off" from the add sheet creates duplicate watches. Route those two templates through the same
   set-event path as the device switches (web add-alert.tsx setEvent).
3. Day sections come out of date order (backend order is unresolved first). Sort sections by day newest first, rows by ts.
4. The device on/off switches send ends_on = end of cycle and switch themselves off. Send no ends_on there (web actions.ts).
5. deviceAlertQuery needs tests: match on page 2, no match terminates.
6. Offline save shows "check the fields": show the network message for non-ApiError errors.
7. The 403 on cancel is home_read_only, not "only the person who set it"; fix the copy (en, vi) and ux.md 5.3.
8. Remove unused alertsKeys.alerts and the unused RUN_MINUTES export.
9. A failed next page must not show the "couldn't load alerts" banner above a loaded list.
10. Test that all 12 alert kinds produce copy with no raw i18n key, in en and vi.

Found on the emulator (vi, guest of REFIT House 2), outside the alerts feature, fix too:
E1. Now tab and its device rows show watts with 3 decimals ("424,986 W"). Whole watts everywhere watts are shown.
E2. BarChart x labels wrap one character per line ("1/1/1/1/1" stacked) on stats days and standby.
E3. Stats rooms legend shows two entries "Khác" (the unmatched device and the overflow bucket). Name the overflow
    bucket like the Now tab does ("n thiết bị khác").
E4. Dishwasher, Kettle, Microwave, Toaster show the generic "..." icon on devices, device detail, money forecast and
    rooms. Compare with the web's device icon mapping and the app's DeviceIcon; give every catalog type its icon from
    the installed icon set. Alerts without a device (tier, home usage) should use a fitting icon, not "...".
E5. Alert copy shows raw numbers ("1.7%", "2732 đ") while the app locale is vi: format params with the app formatters.
E6. Device detail daily bars (actual) are nearly invisible on the card in light theme; follow design-system for the
    chart colour of actual values.
