# GĐ 5 Plan and overview

Goal: Connect the plan and Now screens to FastAPI and match the web's planning calculations.

1. Plan contract: add API tests for current, basis, history, detail and create/stop. Port math and its tests. Use endpoint-specific errors and invalidate the home-scoped plan cache after writes. Standards: data-layer.
2. Phone plan screens: select 1 to 3 actions, create, view progress, stop with confirmation, and open history records. Connect Money and device detail. Use Vietnamese calendar dates and the backend's allowed start bounds. Standards: UI, data-layer.
3. Overview: test measured usage and the daily privacy path. Use real overview, expected, activity and weather data, plus existing devices and alerts. Group device share and cap the initial activity log at five. Standards: UI, data-layer.
4. Run format and full checks. Coordinator owns live app verification, independent review and commit.

The backend accepts past or current dates only, so the picker shows at most seven valid dates through today. The BarChart already implements the Android dashed target line.

Overview follows mobile UX §2 and §5.1 with the newest open alert and an inbox count that excludes
unrecognized or privacy-restricted rows. Daily mode reads yesterday's main-meter day bucket, skips hourly
endpoints and falls back to kWh at a billing-cycle boundary because current tariff tiers cannot price the
previous cycle reliably. History indicates when its money estimate uses the current tariff.

## Verification

- The web math cases were ported to Jest. The screen test creates a guest plan with a preselected device action and stops it through the confirmation dialog.
- Expo Doctor passed 19 of 20 checks. The SDK version check reported existing differences for Expo, FileSystem, Router, SecureStore, StatusBar, React Native and React Native Screens.
- The coordinator owns Android device and web-to-app parity verification, including a saved guest plan on the shared backend.
- `pnpm format:check && pnpm check` passed with 136 suites and 1,142 tests. The guest plan-flow test also passed with open-handle detection.

## R1 fixes

The nine items in the [fix brief](brief-gd5-fix.md) are addressed in the uncommitted tree.
Review base `ad7fb66`, R1 snapshot `fb044a924e37475251ad5d5302d1670de6468c84`.
The coordinator owns the scoped follow-up and any third review within the stage's three-round budget.

1. Now shows the latest open alert banner and the inbox count. The inbox retains the full list.
2. Exact tests pin yesterday's estimated cost at ₫23,112 and the history estimate at ₫22,680.
   Yesterday uses a kWh title when today starts a cycle. FastAPI's
   `billing/routes/bill.py` uses the same home ID for daily and detailed members, and
   `billing/services/bill.py` sums `reading_1d` for the cycle and reports today's partial bucket
   separately. Subtracting `today_kwh` before pricing yesterday is correct.
3. The plan builder waits for the basis response to distinguish a missing tariff from missing readings.
4. PlanPage takes DetailHeader's `backIcon` value.
5. The running-plan header has one trailing control. Its options sheet contains history and stop.
6. Separate queries keep live measurements available during model errors. A model 5xx hides the delta,
   while retries and pull-to-refresh still run through the query layer.
7. The Money CTA uses the savings-plan copy when there is no next tier.
8. Money owns the plan entry, with both destinations in the forecast card. If the tariff disappears, an
   active plan is still reachable from the Money empty state because it has its own recorded data.
9. Now labels the overflow with the number of devices and hides slices that display 0 kWh. Stats rooms
   was the other grouped chart found. Its count label stays and its chart skips slices below half a đồng.

The focused tests reproduced the behavior defects before the fixes. The exact amount and cycle-boundary tests
confirmed existing behavior. `pnpm format:check && pnpm check` passed with 136 suites and 1,155 tests.
`npx expo-doctor` again passed 19 of 20 checks and reported the same seven SDK package mismatches.
Android and web parity checks remain with the coordinator.
