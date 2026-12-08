# Intent: Expo redesign, from scratch, starting with the auth module

Record: none. Approved: the user delegated every decision ("cứ chủ động, không cần hỏi") on 2026-12-08.
Base: `7069c31` (clean tree, pushed).

## Problem

The Expo app has two UIs: the new design system (`docs/design-system/`, Sense-style, emerald, Geist, pill buttons,
floating tab bar) and a pile of screens built before it. The old screens are bad and must not influence the new ones.
The gluestack parts in `src/components/ui` still carry old looks (`rounded-2xl` buttons, `min-h-12`), and the look is
mixed into the vendored files, so a gluestack upgrade or a design change means editing vendored code.

## Outcome

1. All old screens and their routes are gone. The data layer (`src/lib`, `src/stores`, feature `api/queries/hooks`) stays.
2. One **skin layer** turns every gluestack part into the design system, kept apart from the vendored structure so
   a gluestack upgrade and a styling change are separate, small edits.
3. The **auth module** is rebuilt on that skin to feature parity with web (functionality, not layout): sign-in
   (Google, email, demo home), no-home (join by invite code), settings hub, account, home and members, edit home,
   notifications, privacy and data control. UI follows the mock screens in `docs/design-system/index.html`.
4. Later modules (money, stats, devices, alerts, plan, Wappi rest) reuse the skin and the shared components. They are
   not part of this change; their tabs show a placeholder state until their turn.

## Constraints

- Obey `docs/*.md` rules, `AGENTS.md`, `.claude/rules/`, design guards. No Mobbin/impeccable/taste for UI.
- Hand-copy vendored gluestack only; never `gluestack-ui add/init`. No new packages unless unavoidable.
- Keycloak holds register, reset password, 2FA, sessions: the app opens those pages, it does not rebuild them.
- Strings are i18n keys, `en` and `vi` with the same keys. 48 dp touch targets. Tokens only.

## Open questions (decided, not asked)

- Web has no "create home" route found: no-home offers join-by-code and demo homes only.
- No src/theme/ folder: the skin lives in `src/skin/` (it is the one place for looks; a rule change is recorded in docs).
