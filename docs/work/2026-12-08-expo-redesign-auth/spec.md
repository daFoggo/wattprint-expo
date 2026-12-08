# Spec: skin layer, shared components, auth module

Record: none. Approved by delegation 2026-12-08. Source of truth for looks: `docs/design-system/DESIGN.md`,
`gallery.html` (components, all states), `index.html` (screens). Rules: `docs/components.md`, `docs/design-system.md`,
`docs/architecture.md`, `docs/data-fetching.md`, `docs/client-state.md`, `docs/performance.md`, `.claude/rules/*`.

## 1. Clear (R1)

Delete old UI: `src/screens/{alerts,bill,plan,settings,settings-dev,no-home,money,devices,stats,shared,app-header}`,
`src/screens/auth/*`, the routes that mount them (`src/app/(app)/{alerts,bill,plan,devices,stats,settings}`, `(auth)/sign-in.tsx`
body) and their feature `components/` that only old screens use. Keep: `now`, `wappi`, `not-found`, `route-error`,
`src/components/*` (non-ui), `src/lib`, `src/stores`, `src/hooks`, `src/i18n`, every feature's `api`, `schemas`, `queries`,
`hooks`. Tabs `money`, `stats`, `devices` keep their route file and render one `EmptyState` placeholder ("Sắp có") until
their module. `now` and `wappi` must still build and pass their tests. Orphaned i18n keys are removed. Dead mock data
stays only if `now`/`wappi` use it.

Acceptance: `pnpm check` green, no import of a deleted file, boundaries test green, app routes resolve.

## 2. Skin layer (R2)

Goal: the look of every gluestack part is data in one place; the vendored file keeps only structure.

- New folder `src/skin/`, one file per part: `button.ts`, `input.ts`, `text.ts`, `heading.ts`, `card.ts`, `badge.ts`,
  `switch.ts`, `progress.ts`, `modal.ts`, `actionsheet.ts`, `divider.ts`, `pressable.ts`, `icon.ts`. Each exports the
  `tva` style objects and variant maps (same names the vendored file used, e.g. `buttonStyle`, `buttonTextStyle`).
- Each vendored `src/components/ui/<part>/index.tsx` imports its styles from `@/skin/<part>` and defines none inline.
  That is the only edit made to vendored files; it is recorded in `README.md` Decisions and `docs/components.md`
  (Vendored UI). An upgrade = re-copy the part, replace the inline `tva` blocks by the import.
- A separate skin tokens markdown file is not created. New design tokens that are not colour (radius scale `s 8 / m 12 / l 16 / xl 24`,
  font families Geist / Geist Mono / Geist Serif, number type) are added to `src/global.css` `@theme`, mirroring
  `docs/design-system/tokens.css`.
- Values come from `DESIGN.md` Components + `gallery.html`: Button pill (`rounded-full`), visible height 40 (`lg` 48),
  hit area 48 via `hitSlop`; destructive `bg-destructive`; Input filled `bg-secondary` `rounded-2xl` 48, focus ring
  `ring`, error `destructive`; Card `rounded-3xl` (24) no border no shadow; Switch 52x32 `primary-strong`; Modal dialog
  radius 28; Actionsheet sheet radius 24. Press = `/90`, disabled = opacity 40.
- Variant and size names stay stable (`variant`, `size`); call sites never override look.
- `src/components/ui/**` stays in sdlc `protect`; the skin folder is not protected. `eslint.boundaries.js` lets
  `components` import `skin`; `skin` imports nothing from the app. `scripts/design-guard.test.ts` also scans `src/skin`
  (no hex, no `dark:` colour pairs: roles only).
- Light and dark both render from role tokens only.

Acceptance: each part has a skin test (variant -> class contains expected tokens, e.g. `buttonStyle({variant:'default'})`
has `bg-primary-strong` and `rounded-full`); design guard scans skin; `docs/design-system.md` usage tables updated;
`wattprint-base` skin updated in the same commit.

## 3. Shared components (R3)

In `src/components` (needed by two or more features from day one), kebab-case, compound parts, `variant`/`size`,
`ref` as a prop, no boolean look props, 48 dp targets, a11y role + label, built only on `ui/*` parts and tokens:

| Component | Parts and props | Mock source |
| --- | --- | --- |
| `list-group` | `ListGroup`; `ListRow` (`icon?`, `title`, `subtitle?`, `value?`, `trailing: 'chevron' \| 'none' \| ReactNode`, `size: 'default' \| 'tall'`, `tone: 'default' \| 'danger'`, `onPress?`, `leading?` slot) | `.list/.li` |
| `avatar` | `Avatar` (`initials`, `tone: 'default' \| 'me'`) | `.av` |
| `banner` | `Banner` (`tone: info \| success \| warning \| error`, `icon?`, children) | `.banner` |
| `form-field` | `FormField` (`label?`, `error?`, `hint?`, children = `Input`) | `.field/.lbl` |
| `sheet-header` | `SheetHeader` (`title`, `onClose`, `onConfirm?`, `confirmLabel`) | `.shead` |
| `choice` | `ChoiceGroup`, `ChoiceItem` (`icon?`, `selected`): selected = tint + check, never a border | `.choice` |
| `radio-row` | `RadioRow` (`title`, `subtitle?`, `selected`, `onPress`) | `.radio` |
| `switch-row` | `SwitchRow` (`title`, `subtitle?`, `value`, `onValueChange`, `disabled?`) | `.switch` |
| `confirm-dialog` | `ConfirmDialog` (`title`, `body`, `confirmLabel`, `tone: 'default' \| 'danger'`, `onConfirm`, `onCancel`) on `ui/modal` | `.dialog` |
| `snackbar` | `showSnackbar(text)` + host mounted in `(app)/_layout` and `(auth)/_layout` | `.snackbar` |

Existing reusable pieces are used, not rewritten: `DetailHeader`, `CollapsingScrollView`, `RoundIconButton`,
`states/*`, `LanguageSwitch`, `SegmentedControl`. A shared component that duplicates one of them is rejected in review.

Acceptance: each component has a render test (default, pressed/selected, a11y role/label) and a gallery-matching class
check; `docs/design-system.md` section 6 lists them.

## 4. Auth module (R4)

Looks per `index.html` screens `signin`, `demo`, `settings`, `account`, `home`, `home-edit`, `notif`, `privacy`.
Behaviour parity with web (`wattprint-nextjs` `features/auth|home|privacy`); data layer reused from `src/lib/auth-*`,
`src/features/{auth,household,profile,privacy,notifications}`. Missing client calls are added to the feature `api.ts`
with a Zod schema after reading `/openapi.json` (never guessed).

Screens and routes (routes thin; bodies in `src/screens/<area>`; Vietnamese copy per DESIGN.md Voice):

1. **Sign-in** `(auth)/sign-in`: Wappi mark, "Hiểu điện nhà mình", Google button, "hoặc", email `FormField` + Primary
   "Tiếp tục" (starts Keycloak with `login_hint`), link "Xem thử nhà mẫu". Loading disables buttons; failures show a
   `Banner tone=error` with the mapped message (`auth-error`); cancel is silent. Offline shows `OfflineState`.
2. **Demo homes sheet** (`Actionsheet`): list of demo homes (Avatar, name, province, people, "chỉ đọc"), tap = guest
   sign-in; loading skeleton state, error with retry.
3. **No-home** (signed in, no home): Wappi mark, one sentence, invite-code `FormField` + "Vào nhà" (accept invite,
   code trimmed 1-32 chars, errors inline), "Xem nhà mẫu" opens the demo sheet, "Đăng xuất" as link.
4. **Settings hub** `(app)/settings`: identity row (Avatar me, name, "Tài khoản và bảo mật"), Nhà (name + people, Thông
   tin điện), Ứng dụng (Thông báo, Quyền riêng tư, Giao diện = system/light/dark sheet, Giới thiệu), version footer.
   Guests see identity as "Khách" and account-changing rows disabled.
5. **Account** `settings/account`: identity card (name, email), Sửa tên (sheet, PATCH profile via Keycloak
   account action as web), Mật khẩu and Xác thực 2 bước and Phiên đăng nhập (open Keycloak account action in the
   browser, as `useAccountAction` does today), Ngôn ngữ (vi/en sheet), "Đăng xuất" outline, "Xoá tài khoản" danger row
   -> `ConfirmDialog` -> delete -> signed-out.
6. **Home and members** `settings/home`: invite code card (code in mono, "Chia sẻ mã" via system share, "Đổi mã"),
   members list with role; owner can change role / remove (sheet), member can "Rời nhà" (`ConfirmDialog`).
7. **Edit home** (sheet from header pencil): name, home type `ChoiceGroup`, people segmented 1-2 / 3-4 / 5+, billing
   day and province rows (pickers in sheets). Saves with `PATCH /homes/current`; the check button is disabled until
   dirty and valid.
8. **Notifications** `settings/notifications`: email consent row, `SwitchRow` per alert/summary preference, optimistic
   update with rollback on error.
9. **Privacy** `settings/privacy`: `Banner success` statement, Wappi-visibility `RadioRow` x3 (consent per purpose),
   Dữ liệu gửi đi (outbound, 30 days), Giữ dữ liệu, Tải dữ liệu về (export), Xoá lịch sử and Xoá toàn bộ dữ liệu nhà
   (danger rows, always `ConfirmDialog`, owner only).

Every data screen renders loading, empty, error, offline from `components/states/*`; refresh errors keep cached data.
Mutations invalidate the query keys they change. Lists under 100 rows use `ScrollView`; no `FlashList` here.

Acceptance: per screen, a render test with mocked data (happy path, error, loading); mutation hooks have tests for
success and rollback; auth hooks keep their tests; `scripts/*` guards green; i18n en and vi keys equal; light and dark
checked on device by screenshot; verifier report in `review.md`.

## 5. Areas of concern

- `riskyPaths` include `src/features/auth/**`: any change there needs a test first and the full R1.
- Vendored edit under protect: the skin edit is a recorded deviation, applied through the user-approved path.
- Button hit area: visible 40 and `hitSlop` 4 each side must pass `scripts/design-guard.test.ts` 48 dp rule or the guard is
  changed in the same commit with the reason (design system says visible 40, touch 48).
- Demo home guest tokens expire: sign-out on 401 must still work after the rebuild.
- Deleting old routes may break deep links in `+native-intent.tsx` and `auth-redirect.ts`.
- Keycloak browser round-trip (Google, account action) cannot be unit-tested; verify on the phone.

## 6. Out of scope

Money, stats, devices, alerts, plan, Wappi redesign, mock mode, iOS, push notifications, a create-home flow, native
register/reset screens.
