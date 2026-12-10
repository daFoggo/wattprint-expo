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
translations go in src/i18n/locales/areas/wappi.{en,vi}.json (register the area like the others). Metro on 11094 and an
emulator belong to the coordinator: do not start, stop or drive them. The local stack (gateway
http://localhost:21093/api/v1) is up; read its OpenAPI if the exported one differs.

Your stage: GĐ 6, Wappi text chat. plan.md row 6; ux.md screen 5.12 (voice/speech parts are stage 7: leave them out,
no stubs); spec.md section 4 Wappi rows. SSE chat on the existing createApiClient stream mode and
src/lib/sse.ts readSseEvents (copy the web's features/copilot/stream.ts event handling), steps, all 10 widget types,
sources, "data sent out" view, ended-watch state, conversation list, delete all, rating, "wappi" consent (the privacy
feature owns consent: compose in the screen, features never import each other), personal-data blocking (copy the web's
privacy.ts with its tests), the 7 suggestion topics. A demo guest can use Wappi (spec section 2). Remove the mock
copilot data (mock-data, widgetSamples, demo ids) and every mockResponse in copilot. Widget links such as
/stats/peers and /stats/standby must open those screens. Entry points: the Wappi tab and "Nhờ Wappi" in alerts.
Lists that can reach hundreds of messages follow docs/performance.md; keyboard handling must keep the composer visible
on Android. Own: src/features/copilot, src/screens/wappi, the wappi tab and routes.
