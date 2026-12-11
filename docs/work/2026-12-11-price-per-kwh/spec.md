# Spec: per-kWh price for device and room money

Lane L (money). Repos: `wattprint-expo`, `wattprint-nextjs`. Approval: the owner delegated the calls (2026-12-11).

## Problem

Device and room money is `device kWh × price`. Today the price is `bill.amount_total / Σ devices.month_kwh`. The two
numbers cover different windows: `amount_total` is the billing cycle, which starts on `billing_cycle_day`; `month_kwh`
starts on the 1st of the calendar month. When the cycle does not start on the 1st, the price is wrong. Early in a
calendar month it can be many times too high.

## Requirement

- The price is `bill.amount_total / bill.kwh`: the money and the kWh of the same cycle, VAT included.
- No bill, or `bill.kwh` is 0: the fallback `2.700 đ/kWh` (`DEFAULT_VND_PER_KWH` in the app, `PRICE` in the web).
- Device money keeps its meaning: the device's kWh this calendar month × that price. Labels do not change.
- Web `getDevice` no longer reads the device list to find a price.

## Areas of concern

- `bill.kwh` includes the home's kWh no device explains, so the price is the home's average. That is the right price
  for any kWh of this cycle.
- A cycle that straddles two tariffs still gives one average; acceptable for an estimate shown with "~".
