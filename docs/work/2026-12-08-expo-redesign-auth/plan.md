# Expo redesign, auth module: implementation plan

> Executed through Orca workers (agent `antigravity` for implementation; planning, review and verification by Claude).
> Workers edit files and run tests; they never commit. The coordinator commits one commit per task after the gate.

**Goal:** clear the old UI, add a skin layer for gluestack, shared design components, and rebuild auth on them.
**Architecture:** `src/skin/*` holds every `tva` look; vendored `ui/*` imports it. Shared components in `src/components`.
Screens in `src/screens/<area>`, routes thin in `src/app`. Data layer untouched except missing `api.ts` calls.
**Tech stack:** Expo SDK 58, RN 0.88, Uniwind, gluestack-ui 5 (stable pins), TanStack Query, Zustand, Zod, Jest/RNTL.
**Spec:** `spec.md` (this folder). Intent: `intent.md`.

## Global constraints

- Read first: `.claude/skills/wattprint-base/SKILL.md`, then the doc named by the row for the area.
- Colour by role tokens only; green text and Button fills use `primary-strong`; `border-input` for bordered controls.
- `ref` as a prop, no `forwardRef`/`useContext` outside `components/ui`; `variant`/`size`, no boolean look props.
- Strings in `src/i18n/locales` en + vi, equal keys; Vietnamese per DESIGN.md Voice (sentence case, no "!").
- Install nothing without `npx expo install`; never `gluestack-ui add/init`; never `eas build`.
- Tests first for new logic (a branch, a parser, a data write); render tests for components; no test for a constant.
- Gate for every task: `pnpm format:check && pnpm check` green, real output reported.
- Workers do not commit. Only touch the files the task names.

## Review focus (inputs the spec implies but no happy-path test covers)

1. Guest session expires mid-use: a 401 must sign out and land on sign-in, not loop (Task 5).
2. Invite code with spaces, lowercase, 33 chars, or already-member error: inline message, no crash (Task 5).
3. Owner removes self or the last owner leaves: UI must block or the API error shows inline (Task 6).
4. Delete account while offline: dialog confirms, then shows an offline error, session intact (Task 6).
5. Dark theme + 200% font scale: no clipped text in rows, buttons and sheets (Tasks 2, 3).

## Wave plan

```
Wave 1  (parallel)  T1 clear old UI        T2 skin layer
Wave 2              T3 shared components
Wave 3  (parallel)  T4 sign-in + demo + no-home      T5 settings hub, account, home, notifications, privacy
Gate    R1 review (Opus) -> fix pass -> R2 scoped -> device run + screenshots -> docs sync
```

T4 and T5 touch disjoint folders; they only share T3 components and `src/i18n/locales/*` (each owns its key prefix:
T4 `auth.*`, `noHome.*`; T5 `settings.*`, `account.*`, `home.*`, `notifications.*`, `privacy.*`).

---

### Task 1: Clear old UI

**Files:** delete and edit as in spec section 1; modify `src/app/(app)/_layout.tsx`, `src/app/(app)/(tabs)/{money,stats,devices}.tsx`,
`src/lib/auth-redirect.ts` and `src/app/+native-intent.tsx` only if they reference deleted routes.
**Standards:** `docs/architecture.md`, `docs/design-system.md#state-components`.
**Interfaces:** Produces: tabs `money`, `stats`, `devices` each render `<EmptyState icon title>`; `(app)` Stack has only
`(tabs)` and `settings` (empty route group kept for Task 5); `(auth)` Stack has `sign-in`.

- [ ] Step 1: `grep` each deleted folder for importers outside itself; list them in the report.
- [ ] Step 2: delete folders, routes, orphan feature components, orphan i18n keys, orphan tests; fix every importer.
- [ ] Step 3: placeholder tabs use `EmptyState` with i18n key `comingSoon.title` (vi "Sắp có", en "Coming soon").
- [ ] Step 4: `pnpm check` and `pnpm format:check` green; `rg "screens/(alerts|bill|plan|settings|money|devices|stats)"` empty.

### Task 2: Skin layer

**Files:** create `src/skin/{button,input,text,heading,card,badge,switch,progress,modal,actionsheet,divider,pressable,icon}.ts`
and `src/skin/skin.test.ts`; modify each `src/components/ui/<part>/index.tsx` (import only), `src/global.css` (`@theme`
radius + font tokens), `eslint.boundaries.js`, `scripts/design-guard.test.ts`, `.claude/sdlc.json` (no change to protect),
`README.md` Decisions, `docs/components.md` Vendored UI, `docs/design-system.md` section 1 + 6, `.claude/skills/wattprint-base/*`.
**Standards:** `docs/components.md#3`, `docs/design-system.md#1-tokens`, `DESIGN.md` Components.
**Interfaces:** Produces `@/skin/<part>` exporting the same style names the vendored file used before (`buttonStyle`,
`buttonTextStyle`, `buttonSpinnerStyle`, `buttonSpinnerColorStyle`, `buttonIconStyle`, `buttonGroupStyle`, `inputStyle`,
`cardStyle`, `textStyle`, `headingStyle`, ...). Variant and size keys unchanged.

- [ ] Step 1: write `skin.test.ts` first: for each part, `style({variant,...})` contains the expected role tokens and
      radius (`buttonStyle()` has `rounded-full` and `bg-primary-strong`; `cardStyle()` has `rounded-3xl`, no `border`).
      Run: `pnpm jest src/skin` -> FAIL.
- [ ] Step 2: move each inline `tva` block into `src/skin/<part>.ts` and restyle against `gallery.html` values in spec 2.
- [ ] Step 3: vendored files import from the skin; remove inline blocks; visible Button height 40 with `hitSlop` so the hit
      area is 48 (adjust `design-guard` min-height rule in the same commit, with the reason).
- [ ] Step 4: boundaries + guard updated; docs and skill updated; `pnpm check` green, `pnpm jest src/skin` PASS.
- [ ] Step 5: compare against `gallery.html` by reading its CSS (`components.css`) for each state; list any deviation.

### Task 3: Shared components

**Files:** create `src/components/{list-group,avatar,banner,form-field,sheet-header,choice,radio-row,switch-row,confirm-dialog,snackbar}.tsx`
with colocated `*.test.tsx`; `src/stores/snackbar-store.ts` (+test); modify `src/app/(app)/_layout.tsx` and
`src/app/(auth)/_layout.tsx` to mount the snackbar host; `docs/design-system.md` section 6.
**Standards:** `docs/components.md`, `docs/design-system.md#5-android-rules`, `.claude/rules/ui.md`.
**Interfaces:** Produces exactly the props in spec section 3. `showSnackbar(text: string): void` from
`@/stores/snackbar-store`'s `useSnackbarStore.getState().show`. Consumes Task 2 skin.

- [ ] Step 1: per component, the failing render test: renders title/subtitle, calls `onPress`, has `accessibilityRole`,
      `selected` shows the check icon and no border class, danger tone uses `text-destructive`.
- [ ] Step 2: implement on `ui/*` parts; no new look props; use `Pressable` from `ui/pressable` with `min-h-12`.
- [ ] Step 3: `showSnackbar` auto-hides after 4 s (fake timers test) and announces via `accessibilityLiveRegion="polite"`.
- [ ] Step 4: `pnpm check` green.

### Task 4: Sign-in, demo sheet, no-home

**Files:** create `src/screens/auth/{sign-in,demo-homes-sheet}.tsx`, `src/screens/no-home/index.tsx`, tests;
modify `src/app/(auth)/sign-in.tsx`, route that renders no-home (`src/app/(app)/...` gate), `src/features/household/api.ts`
only for a missing call; locales prefix `auth.*`, `noHome.*`.
**Standards:** `docs/data-fetching.md`, `src/features/auth/**` is risky: tests first.
**Interfaces:** Consumes `useSignIn`, `useSignInGuest`, `useSignOut`, household demo and join hooks (existing; verify names).

- [ ] Step 1: failing tests: sign-in shows Google, email, demo link; invalid email shows inline error and does not call
      `signIn`; sign-in failure shows `Banner error`; cancel shows nothing.
- [ ] Step 2: failing tests: invite code `" abc "` is trimmed and sent; empty or 33 chars blocked with message; server
      "already a member" maps to inline text; demo sheet lists homes, error state retries.
- [ ] Step 3: implement screens per spec section 4 items 1-3 with shared components only.
- [ ] Step 4: `pnpm check` green.

### Task 5: Settings hub, account, home and members, edit home, notifications, privacy

**Files:** create under `src/screens/settings/{index,account,home,home-edit-sheet,notifications,privacy,privacy-data}.tsx`
+ tests; modify routes in `src/app/(app)/settings/*`; add missing calls to `src/features/{profile,household,privacy,notifications}/api.ts`
(+ schemas, queries, mutation hooks with optimistic rollback); locales prefixes `settings.*`, `account.*`, `home.*`,
`notifications.*`, `privacy.*`.
**Standards:** `docs/data-fetching.md`, `docs/client-state.md`, `docs/design-system.md#headers-and-tab-bar`.
**Interfaces:** Consumes Task 3 components, `DetailHeader`, `CollapsingScrollView`, `ConfirmDialog`, `showSnackbar`.

- [ ] Step 1: read the FastAPI `/openapi.json` for the endpoints in the spec; record each path in the report.
- [ ] Step 2: failing mutation tests: notification toggle rolls back on error; remove member invalidates the member list;
      delete account clears the session; leave home blocked when last owner (inline error).
- [ ] Step 3: failing screen tests per screen (loading, error, happy); guests see disabled account rows.
- [ ] Step 4: implement the nine screens per spec; danger rows always go through `ConfirmDialog`.
- [ ] Step 5: `pnpm check` green.

### Task 6: Gate

- [ ] Full verify on the final tree, package for R1 (`review-package.mjs 7069c31`), dispatch `sdlc:reviewer` full, fix pass,
      scoped R2, device run on Pixel 8a with screenshots (light and dark) shown in the chat, `docs/debt.md` updated.
