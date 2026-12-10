Repo: D:\Dev_Projects\project-wattprint\wattprint-expo. Read AGENTS.md, CLAUDE.md, .claude/rules/ first. Test first for
A previous worker ran out of quota partway: some of these fixes may already be in the working tree. Check each one first.
each behaviour fix, no new dependency, smallest complete change. Do not commit, do not ask questions. Other workers are
editing src/features/billing, src/screens/money, src/features/stats, src/screens/stats, src/features/energy,
src/features/devices/pricing.ts and src/screens/mock-consistency.test.ts: do not touch those.

Fix these review findings on the devices stage:
1. Must. src/screens/devices/index.tsx: when the home query fails or is paused with no cache, the tab spins forever.
   Count the home query in the failed and paused checks, as src/screens/now/index.tsx does. Same check for the device
   detail and runs screens. Tests for failed and offline.
2. Should. src/features/devices/components/device-row.tsx duplicates ListRow in src/components/list-group.tsx. Use
   ListRow (leading, two-line value, size tall, chevron); add a subtitle tone to ListRow only if the green line needs it,
   with a test; delete DeviceRow.
3. Minor. Remove dead forecastBarWidth (src/features/devices/forecast-math.ts) and its test.
4. Minor. tariff_not_found and home_not_found come back as null and the detail screen then says it needs 7 days of
   readings. Show that text only for forecast_unavailable; say what is true for the others.

Done means: pnpm exec jest on your files and src/components, eslint and tsc clean for your files. Report files changed.
