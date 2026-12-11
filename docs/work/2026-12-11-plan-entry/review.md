# Review: savings plan card on Now

Base: `2a4368b`. Snapshot: `add8949`. Budget: R1 full plus up to two scoped rounds; one round used.

## R1 (full, sdlc:reviewer, Opus)

Verdict: ship. Must 0, Should 0, Minor 1.

| Minor | Fix |
| --- | --- |
| The "not loaded" test never set up the failure path of R3 | Replaced by a test where `/insights/plans/current` throws `ApiError(500)`: it waits for the request, then asserts no plan card, no error text and no retry button |

Declined by the reviewer: the no-plan card has no chevron. Intended: with no plan, `/plan` only says "no plan", so
the card's one action is the create button.

## Checks

- tsc clean; eslint `src/screens/now` clean; prettier clean; `src/screens/now` tests 16/16; docs-links and
  design-guard pass.
- Emulator (`emulator-5554`, vi, light): the no-plan card shows under the alert banner; "Lập kế hoạch" opens
  Lập kế hoạch (`/plan/new`); no `E` lines in the JS log. The running-plan state is covered by tests only (the
  demo home has no running plan).
