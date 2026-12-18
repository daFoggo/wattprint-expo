# Review (R1 only, full; verdict ship, must=0 should=0 minor=3)

Base: expo 58f050c, nextjs aa2188a.

1. Minor, fixed: the now tab could flash the vs-usual chip before the away read arrived. The chip now waits
   while that read is loading (test first).
2. Ruling: "delete `deviceLevels`/`deviceLevelTemplate`" rejected — `device-alert-options.tsx` imports both.
3. Ruling: "return early before reading away periods when there is no model" rejected — the two reads run in
   parallel and `getAwayPeriods` is cached per request; returning early would add a waterfall. Cost if wrong:
   one extra backend call on Overview for by-day or model-less homes.
