# Debt

## 2026-12-08 Leftover pre-redesign UI

Still open. Audit against `docs/design-system/gallery.html`.

| File | Gap |
| --- | --- |
| `src/components/charts/stack-bar.tsx` | The gallery `.stack` rounds each segment (pill) with a 3 dp gap and a 10 dp minimum width. Here the container clips the segments, and the gap is 2 dp. |
| `src/screens/not-found/not-found-screen.tsx` | Title is a bare `Text` with `text-2xl font-bold` instead of `Heading` (`heading-3`). |
| `src/components/charts/bar-chart.tsx` | The `border-2 border-dashed` forecast bar has no gallery rule. Decide with the charts redesign. |

## 2026-12-11 UI polish deferred by the owner

The owner finds the UI still plain and untidy, the alert parts most of all (home banner, alerts screen). Deferred until
the web-parity features are finished (`docs/work/2026-12-11-expo-web-parity`). Redo them from `docs/design-system/`.
