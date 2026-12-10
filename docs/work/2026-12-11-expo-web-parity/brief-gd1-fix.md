Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/ first. Test first for
each behaviour fix, no new dependency, smallest complete change. Do not commit, do not ask questions. Other workers are
editing src/features/stats, src/screens/stats, src/features/devices, src/screens/devices, src/features/energy,
src/lib and src/screens/mock-consistency.test.ts: do not touch those.

Fix these review findings on the money stage (backend ../wattprint-fastapi is read-only truth):
1. Must. src/features/billing/forecast.ts daysNeededForForecast counts from the cycle start, but the backend returns
   forecast_unavailable when the LAST 28 DAYS hold fewer than 7 full days of readings (see forecast.py). Either count
   from the real daily readings the screens already can get (as the backend does) or show only the generic "needs at
   least 7 full days" text. Never show a wrong countdown. Test.
2. Should. src/screens/money/index.tsx: when /billing/history fails on first load the past-bills block vanishes. Show
   ErrorState with retry in that block, like the forecast card.
3. Should. src/screens/money/forecast.tsx chart x labels are spread evenly, so "Today" sits in the middle regardless of
   the highlight dot. Pass only start and end labels (or position truthfully).
4. Should. src/features/billing/schemas.ts: unknown device factor or advice keys fail the whole response. Parse key as
   string and drop unknown items in the mapper. Test with an unknown key.
Minor: remove dead evidenceDir and key money.billRange; fetchBillHistory uses isMissingCode; plural forms (_one/_other)
for needMoreDays and averagePerCycle if they stay; format numeric deviceTips params with formatNumber; make
runningBillQuery and currentBillQuery (used by Now) share one query key and fetch so a refresh updates both.

Done means: pnpm exec jest on your files and src/screens/money and src/screens/now, eslint and tsc clean for your
files. Report files changed.
