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

You are the only worker in this working tree. Check with pnpm format:check && pnpm check before reporting. Your
translations go in src/i18n/locales/areas/alerts.{en,vi}.json (register the area like the other areas). Do not delete
or change mock files or schemas that a screen outside your area still imports.

Your stage: GĐ 3, alerts. ux.md screens 5.3 and 5.4 plus the alert section of device detail (5.11), spec.md section 4
alert rows, plan.md row 3: paginated inbox (X-Total-Count through onResponse), seen, feedback, add from template (copy
the web's templates.ts and sources.ts with their tests), watches and cancel, auto-alert toggles (link to the existing
notification settings), all 12 alert kinds with the web's copy and all 8 save error codes. A demo guest cannot write
(spec section 2); a "daily" home hides power and device templates. The permission prompt of ux section 4 is a later
stage (3b): leave one obvious call site comment, no stub code. Own: src/features/alerts, src/screens/alerts, the alerts
route, the alert section in src/screens/devices/detail.tsx, the entry points that open alerts.
