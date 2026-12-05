# Native Google sign-in

Opened: 2026-12-05. Source: `docs/work/2026-12-05-mobile-native-auth/spec.md`.

## Why it matters
It would replace the browser step for Google.

## Facts (measured or verified)
- The local stack runs Keycloak 26.2.5, which has no standard exchange of a Google ID token for a public client (record: `docs/work/2026-12-05-mobile-native-auth/research.md`).

## Ideas (not verified)
- unverified: Keycloak can broker it without a backend change.

## Start when
Keycloak is upgraded to 26.6 or later.

## Done when
A phone signs in with the system Google sheet and gets a Keycloak session.

## Docs touched
`docs/client-state.md`, `README.md`.
