# Spec: GĐ 8, finish web parity

Lane M, base `b8bfe23`. Plan: `docs/work/2026-12-11-expo-web-parity/plan.md` row 8. Approval: the owner delegated the calls
(2026-12-11). The per-kWh price fix is lane L with its own spec: `docs/work/2026-12-11-price-per-kwh/spec.md`.

## Goal

Close the last parity gaps with the web and remove what only served the mock phase.

## Requirements

1. **Member search.** From 8 members, the home settings screen shows a search field. It filters by name or email,
   case-insensitive, trimmed. No match shows an empty state. Under 8 members there is no field.
2. **Partial join.** Accepting an invite can save the membership and then fail to read the home from energy
   (`energy_unavailable`, `energy_timeout`). Treat that as joined: drop the cached home data so the app shows the
   "home is loading" state, not an error. Any other error stays an error.
3. **Cleanup.** Delete the mock layer (`lib/mock`, scenario store, coming-soon screen) and dead components. Fixtures move
   to `src/features/<name>/fixtures.ts`, imported only by tests. Docs stop describing the mock layer.
4. **Brand icons.** App icon, adaptive icon, splash (light and dark) and notification icon use the web logo (house with
   three circuit dots, emerald `#0A9B54`), drawn by a committed script.
5. **Expo Doctor** passes: packages match SDK 58.
6. **Parity table** (`docs/work/2026-12-11-expo-web-parity/spec.md` §4) re-checked against the current web.

## Areas of concern

- Partial join: the backend (`wattprint-fastapi/services/account/account_service/routes/home.py`, `accept`) saves the
  membership before it calls energy. If a future backend reorders that, these codes would no longer mean "joined".
- The threshold of 8 members for search is a judgement call: a short list reads faster without a field.
- Package upgrades (react-native 0.88.2, screens 4.31) change native code; checked by a native rebuild on the emulator only.
