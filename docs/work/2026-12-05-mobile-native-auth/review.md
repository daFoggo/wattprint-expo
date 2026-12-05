# Review: tuned browser sign-in

Bases: see `bases.txt`. Budget: R1 + up to 2 scoped. Used: R1.

## R1 (full): ship, must=0 should=0 minor=2

Both minors fixed after the loop.

1. `src/lib/auth-client.ts` read `access_denied` from the raw URL, so a state mismatch carrying it went silent.
   Now reads `result.error?.code`. New test failed first, then `auth-client.test.ts` 11/11.
2. The theme's side capture stayed dark on a light mobile sign-in (lg and wider). Added `overview-light.webp` and
   switch by theme. Theme `typecheck`, `lint`, `build` pass. Not checked visually.

## Not verified

Live `access_denied` from a Google cancel, Google sign-in (public host 502), iOS, physical phone.
Full `pnpm format:check && pnpm check` waits for the mock work in the same tree.
