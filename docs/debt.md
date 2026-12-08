# Debt

## 2026-12-08 Leftover pre-redesign UI

Audit of `src/components` and `src/screens/{now,wappi,not-found,route-error}` against `docs/design-system/gallery.html`. These do not match and are too big for a local fix. Do not rebuild `now` or `wappi` for them yet.

| File | Gap |
| --- | --- |
| `src/components/stack-bar.tsx` | The gallery `.stack` rounds each segment (pill) with a 3 dp gap and a 10 dp minimum width. Here the container clips the segments, and the gap is 2 dp. |
| `src/components/device-icon.tsx` | No screen imports it (dead). Tile fill `bg-grid/15` matches `.tile`, but delete it or use it in the devices screen. |
| `src/screens/not-found/index.tsx` | Title is a bare `Text` with `text-2xl font-bold` instead of `Heading` (`heading-3`). |
| `src/components/bar-chart.tsx` | No gallery counterpart for the bar chart. The `border-2 border-dashed` forecast bar has no gallery rule. Decide with the charts redesign. |

