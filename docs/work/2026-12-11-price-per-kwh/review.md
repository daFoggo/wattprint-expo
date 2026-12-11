# Review: per-kWh price

Budget: R1 full plus up to two scoped rounds.

- App half: reviewed in the GĐ 8 package (`../2026-12-11-gd8-finish/review.md`), no finding on the price.
- Web half: base `49a211e6ea00c17e18a28b5f2a9fd7f7d931e873`, R1 snapshot `57a8155cf8d40e33c9741ebf0fe7dc16c7594054`.

## R1 web (full, Opus): ship, minor 2

1. Comments in web apps/dashboard/features/energy/schemas.ts still said money is "the home's bill split by kWh". Fixed:
   "device kWh this month × the running cycle's price per kWh".
2. The formula existed three times (billing/forecast.ts `averagePrice`, insight/sources.ts `avgPrice`, the new
   energy/queries.ts `pricePerKwh`). Fixed: one `cyclePrice` in web apps/dashboard/lib/price.ts with its test
   (lib/__tests__/price.test.ts); the alerts, device and statistics pages and the energy queries use it; the two old
   copies are gone. Listed in web apps/dashboard/lib/README.md.

Web `pnpm check` after the Minor pass: exit 0, dashboard 414 tests.

The same duplication existed in the app (`features/alerts/sources.ts` `avgPrice`, an inline formula in
`screens/stats/standby.tsx`). Fixed with the web: `cyclePrice` in `src/lib/pricing.ts` (null without kWh, tested),
`pricePerKwh` builds on it, the two copies are gone. No R2: 0 new logic, the formula only moved, and its tests moved with it.

Verifier skipped: checked by hand on the emulator (2026-12-11, REFIT House 2, cycle from the 1st). The bill is
383,076 đ for 171.9 kWh, and the device money on Thiết bị adds up to about 383k đ.
