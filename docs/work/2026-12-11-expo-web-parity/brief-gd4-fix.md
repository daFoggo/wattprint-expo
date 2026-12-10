Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/ first. Test first for
A previous worker ran out of quota partway: some of these fixes may already be in the working tree. Check each one first.
each behaviour fix, no new dependency, smallest complete change. Do not commit, do not ask questions. A money worker is
still editing src/features/billing and src/screens/money: do not touch those.

Fix these review findings on the statistics stage (spec: docs/work/2026-12-11-expo-web-parity/ux.md section 5.9;
web reference ../wattprint-nextjs/apps/dashboard, backend ../wattprint-fastapi):

1. Must. src/screens/stats/index.tsx: switching range replaces the whole tab with a full-screen loading/offline/error
   state and hides the range control. Keep cached data (placeholderData: keepPreviousData) and render the power state
   inside its card; only the home query gates the full screen. Test: switch range while the new range is loading/offline.
2. Must. src/screens/stats/rooms.tsx and key stats.rooms.forecastEnd: the device forecast amount from the backend is the
   cost from NOW to the end of the cycle (see device_outlook in the backend, web label "Đến hết {end}"). Show
   spent + remaining as the end-of-cycle total (or relabel as the extra to come) and fix test fixtures to real shapes.
3. Should. src/features/stats/rooms.ts: a room with any child device lacking a forecast must return null, not a partial
   sum. Test it.
4. Should. "Nhà tương tự" row on the stats tab and peersLess/peersMore: the percentage is the share of homes, not an
   energy difference. Say "ít hơn N% số nhà" style (en and vi), matching what peers screen means.
5. Should. Delete the old stats mock under src/features/energy (seriesQuery, peersQuery, standbyQuery and their mock
   data/schemas) if only src/screens/mock-consistency.test.ts imports them; drop those cases from that test. Keep
   anything the Now screen still imports.
6. Should. pricePerKwh and the 2700 VND fallback are duplicated in src/features/stats/rooms.ts and
   src/features/devices/pricing.ts: keep one copy in src/lib and use it from both.
Minor, also fix: sub-screens (peers, rooms, usage, standby) spin forever when there is no home or the home query fails;
dead code buildDailyTrend().average, RoomSpendingData.periodEnd, key stats.rooms.share; chart legend says "Today" on
7/30/90-day ranges; use vnDayKey from src/lib/format.ts instead of localDate.

Done means: pnpm exec jest on your files and src/screens, eslint and tsc clean for your files. Report files changed.
