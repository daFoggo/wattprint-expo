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

You are the only worker in this working tree. Stage 5 (brief-gd5.md) is implemented and uncommitted. Fix every item,
each with a test that fails first where it carries logic. Finish with pnpm format:check && pnpm check green. Metro and
the emulator belong to the coordinator.

1. Now tab lists four extra alert rows: ux.md section 2 and 5.1 want only the latest banner plus "Cảnh báo · N cần xem".
2. Add exact-amount tests: Now daily-mode yesterday cost (and periodStart = today shows the kWh title), and the plan
   history money line. Check in ../wattprint-fastapi whether a daily member's running bill kwh includes today's partial
   kWh; if the formula is wrong, fix it.
3. plan/new without a tariff must say to set the tariff (plan.refused.tariff_not_found), not "more readings".
4. plan-page.tsx: replace the boolean `close` with the backIcon value DetailHeader takes.
5. plan/index header: two trailing buttons put the title off-centre; follow DetailHeader's own rule (one action, the
   other moved into the options sheet).
6. A 5xx on /expected alone must not hide watts and today's kWh: treat it as delta null.
7. Money button label with no next tier: "Lập kế hoạch tiết kiệm" (ux 5.5).
8. Ruling: ux.md section 2 moved the plan entry off the Now tab, so remove the "make a plan" button and plan row from
   Now, and make sure the Money forecast card reaches both a new plan and a running plan.
9. Now device share shows two "Khác" entries (the unmatched device and the overflow, here 0 kWh). Same fix as stats
   rooms: name the overflow "n thiết bị khác", and do not show a slice that rounds to 0. Search for other places that
   build such a bucket.
