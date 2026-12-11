# Debt

## 2026-12-08 Leftover pre-redesign UI

Audit of `src/components` and `src/screens/{now,wappi,not-found,route-error}` against `docs/design-system/gallery.html`. These do not match and are too big for a local fix. Do not rebuild `now` or `wappi` for them yet.

| File | Gap |
| --- | --- |
| `src/components/stack-bar.tsx` | The gallery `.stack` rounds each segment (pill) with a 3 dp gap and a 10 dp minimum width. Here the container clips the segments, and the gap is 2 dp. |
| `src/components/device-icon.tsx` | No screen imports it (dead). Tile fill `bg-grid/15` matches `.tile`, but delete it or use it in the devices screen. |
| `src/screens/not-found/index.tsx` | Title is a bare `Text` with `text-2xl font-bold` instead of `Heading` (`heading-3`). |
| `src/components/bar-chart.tsx` | No gallery counterpart for the bar chart. The `border-2 border-dashed` forecast bar has no gallery rule. Decide with the charts redesign. |


## 2026-12-09 Code with no production importer (kept)

Checked by grep over src without *.test.*. Not deleted: each is the mock-era half of a domain that the real-API
work (billing, energy, devices, alerts, plan, copilot; course-docs plan EX-3) will wire to screens. Remove whatever
is still unused when that work ends.

| File | Why it is kept |
| --- | --- |
| src/features/alerts/hooks/use-alert-mutations.ts (and alerts/queries.ts) | Alert acknowledge and mute; screen wiring comes with the alerts API. |
| src/features/plan/hooks/use-plan-mutations.ts | Plan edit actions; same reason. |
| src/features/energy/hooks/use-chart-bar-color.ts | Bar colour for the energy screens. |
| src/components/collapsing-scroll-view.tsx | The tab-screen header pattern in docs/design-system.md section 6; tabs still use ScreenHeader. |
| src/features/household/mock-data.ts | Test fixture (home, dailyHome, viewerHome), not production code. |
| src/components/device-icon.tsx | Listed above: delete it or use it in the devices screen. |

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.
