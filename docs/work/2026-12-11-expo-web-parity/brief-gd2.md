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

Two other workers run at the same time in this same working tree (money, devices, stats). Stay inside your own files.
Your translations go only in your own src/i18n/locales/areas/<area>.{en,vi}.json (already registered). Do not delete or
change mock files or schemas that another screen still imports; keep edits to shared files minimal and surgical (re-read
the file right before editing it). Check your own files with pnpm exec jest <paths>, pnpm exec eslint <paths> and
pnpm exec tsc --noEmit (ignore errors in other workers' files and say so). Report files changed and any contract gap.

Your stage: GĐ 2, devices. Area "devices": device list and device detail (days, power, cycles, tip, 7-day forecast),
screens 5.10 and 5.11. A device 404 has its own screen; a "daily" member sees no runs or watts. Own:
src/features/devices, src/screens/devices, the devices routes. The alert section of device detail belongs to a later
stage: leave it out.
