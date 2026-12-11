# Review: sample previews where data is not ready

Base: `37987fa` (before `PreviewState`). Package snapshot: `b1f6a53`. Built by two Orca workers (antigravity,
`gemini-4-neon-high`): stats on `daFoggo/preview-stats`, money, plan and devices on `daFoggo/preview-money`, merged
into main. Budget: R1 full plus up to two scoped rounds; one round used.

## R1 (full, sdlc:reviewer, Opus)

Verdict: ship. Must 0, Should 0, Minor 3. All fixed after the loop.

| Minor | Fix |
| --- | --- |
| `/plan` with no plan said "when there is enough data", but the user only needs to make a plan | `PreviewState` takes an optional `hint`; `/plan` passes `plan.previewHint`; test asserts the plan hint and the absence of the default |
| Sample device rows had no chevron, real rows do | `DeviceList` always sets `trailing="chevron"` (its one real caller always passes `onSelect`) |
| `ForecastCumulativeCard` was used by the sample only; the real screen built its own card | `ForecastCumulativeCard` is now the wrapper (title plus `children`); the real screen puts its error, loading and chart content in it, the sample its chart |

Declined to judge by the reviewer: on Stats power, switching range over cached data with no points briefly shows
the sample for the old range. Accepted: it is placeholder data and lasts one fetch.

## Checks

- After the merge: `pnpm format:check` pass; `pnpm check` exit 0, Jest 150 suites, 1301 tests passed.
- After the minor fixes: tsc clean; eslint `src/screens/{money,plan,devices}` and `src/components/states` clean;
  Jest on those folders 60 passed.
- Emulator (`emulator-5554`, demo home REFIT House 2, vi, light): `/plan` with no plan shows the sample progress,
  chart and actions dimmed under "Ví dụ" with the plan hint, and the "Lập kế hoạch" footer button stays active; no
  `E` lines in the JS log. The demo homes have data, so the stats, money and devices previews were checked by tests
  only.
