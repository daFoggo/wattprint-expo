# Plan: per-kWh price

Spec: [spec.md](spec.md). Base: expo `b8bfe23` plus the stage 8 tree; web `HEAD` at start.

| # | Repo | Change | Test that proves it | Standards |
| --- | --- | --- | --- | --- |
| 1 | expo | `pricePerKwh(bill?: { amountTotal: number; kwh: number } \| null): number` in `src/lib/pricing.ts`; callers `screens/devices/index.tsx`, `screens/devices/detail.tsx`, `features/stats/rooms.ts` pass the running bill | `src/lib/pricing.test.ts`: cycle 1.000.000 đ / 400 kWh gives 2.500 whatever the device kWh; no bill or 0 kWh gives 2.700; rooms test uses the bill's price | `.claude/rules/` cards for lib and features |
| 2 | web | `pricePerKwh(bill?: { amount_total: number; kwh: number })` in web features/energy/queries.ts; `getDevices` and `getDevice` take the bill (or its promise); `getDevice` stops reading rows; callers pass `getCurrentBill()` | web features/energy/__tests__/queries.test.ts: price from the bill, fallback without one, detail priced without the list | web `.claude/rules/` |
| 3 | both | docs that state the old formula; status.md | `scripts/docs-links.test.ts` (expo) | doc rules |

Risks: a caller still passing a number (typecheck catches it in both repos).
