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
translations go in src/i18n/locales/areas/plan.{en,vi}.json (and now.{en,vi}.json if you add overview copy); register
areas like the others. Metro on 11094 and an emulator belong to the coordinator: do not start, stop or drive them.

Your stage: GĐ 5, plan and overview. plan.md row 5; ux.md screens 5.1 and 5.8; spec.md section 4 plan and overview
rows. Plan: copy the web's math.ts with its tests (same numbers as web), create, run, stop, history, detail; a demo
guest may create and stop plans (spec section 2). "Đang dùng" (now tab): usual level, device share, recent alerts (use
the alerts feature through the screen, features never import each other), activity, weather. Remove the mock plan
data and every mockResponse left in plan, weather and energy; connect the existing "Lập kế hoạch" entry points here and
on money/device detail (ux 5.5, 5.11). Also: the BarChart target line is dashed (ux 5.4).
Own: src/features/plan, src/features/weather, src/screens/plan, src/screens/now, plan routes, those entry points.
