# Sign in with Apple

Opened: 2026-12-05. Source: `docs/work/2026-12-05-mobile-native-auth/spec.md`.

## Why it matters
An iOS release that offers Google sign-in needs a second option that keeps the email private (App Store guideline 4.8).

## Facts (measured or verified)
- The app offers Google and email sign-in (file: `src/screens/auth/sign-in.tsx`). No iOS build or device has been tried.

## Ideas (not verified)
- unverified: Keycloak can broker it without a backend change.

## Start when
Before the first iOS release.

## Done when
An iPhone signs in through the added option.

## Docs touched
`docs/client-state.md`, `README.md`.
