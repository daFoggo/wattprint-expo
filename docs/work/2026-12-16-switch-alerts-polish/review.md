# Review record

- R1 (Opus): must=1 should=4 minor=4. Fixed: dropped Wappi taps, device rows without feedback, missing rollback
  test, stale skill doc, stale contrast comments, unused `className`; alerts empty-tab test added. The IDE ignore
  lines went into their own commit. Left: a one-frame flicker when the first of three taps on one row fails.
- Whole-codebase audit (Opus), commit `fix: audit findings`: no architecture blocker; three bugs, dead code and
  stale docs fixed. Left as they are: add-watch reads its own week of power data (reusing the four-range cache
  would cost three extra requests on a cold open); the option picker sheet keeps a fixed height (FlashList needs a
  bounded one).
- R2 (Opus, scoped): R1 findings addressed, no regression; two missing tests added.
