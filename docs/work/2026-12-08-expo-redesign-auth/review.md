# Review R1 + Emulator Fix Pass (Task 6)

Base commit before fix pass: `af3570f`.

## Findings and fixes

| # | Severity | Finding | Fix (files) |
| --- | --- | --- | --- |
| 1 | MUST | Settings unreachable after old header removal | Built `AppHeader` and `SettingsAvatarButton` (`src/screens/app-header/index.tsx`), moved `initialsOf` to `src/lib/initials.ts`, wired into `Now` (`src/screens/now/index.tsx`), `Wappi` (`src/screens/wappi/{index,workspace}.tsx`), and placeholder tabs (src/screens/coming-soon/index.tsx (đã xoá ở GĐ 8), `src/app/(app)/(tabs)/{money,stats,devices}.tsx`); added `header.settings` in `src/i18n/locales/{en,vi}.json`. |
| 2 | MUST | Demo guests could not open Account to sign out | Enabled identity row on Settings hub (`src/screens/settings/index.tsx`); on Account (`src/screens/settings/account.tsx`), rendered a one-line "Khách" card without raw guest email, showed guest hint banner, disabled account-changing rows, and kept "Đăng xuất" and "Ngôn ngữ" enabled. |
| 3 | SHOULD | Non-owner member got "saved" snackbar in Privacy when no write occurred | Added `disabled` state to `RadioRow` (`src/components/radio-row.tsx`); disabled detail-level choices for non-owners with owner-only note and guarded snackbar on actual writes (`src/screens/settings/privacy.tsx`, `src/i18n/locales/areas/privacy.{en,vi}.json`). |
| 4 | SHOULD | Duplicate "Xoá toàn bộ dữ liệu nhà" row hit same endpoint as "Xoá lịch sử → Tất cả" | Removed duplicate row and `privacy.eraseAll.*` keys; kept one "Xoá lịch sử" row with cutoff/all scope and updated dialog copy to match backend `erase_history` (readings erased, bills rebuilt, device list kept) (`src/screens/settings/privacy.tsx`, `src/i18n/locales/areas/privacy.{en,vi}.json`). |
| 5 | Ruling | `protect` / `@gluestack-ui/core` bump | User-directed; no code change. |
| 6 | SHOULD | `DemoHomeOption` guessed `province` and `occupants` fields the backend never sends | Aligned `demoHomeOptionSchema` to backend `DemoHome` (`key`, `house`, `name`, `devices`) (`src/features/household/schemas.ts`), replaced `demoSubtitle` with device count (`src/screens/auth/demo-homes-sheet.tsx`, `src/i18n/locales/areas/auth.{en,vi}.json`), and fixed test fixtures. |
| 7 | MINOR | Unreachable `guest && status === 401` refresh branch | Removed branch and its test, keeping the 400 `invalid_grant` guest expiry path and test (`src/lib/auth-service.ts`, `src/lib/auth-service.test.ts`). |
| 8 | MINOR | "Rời nhà" row shown for owners on Home settings | Restricted "Rời nhà" row to non-demo members only (`src/screens/settings/home.tsx`). |
| 9 | MINOR | Call-site `opacity-40` overrides on disabled `ListRow`s | Added `disabled` variant (`opacity-40`) to `listRowStyle` (`src/components/list-group.tsx`); removed call-site `opacity-40` from `src/screens/settings/{index,account}.tsx`. |
| 10 | MINOR | Unhandled rejection from `Share.share` on Home settings | Wrapped `Share.share` in `try/catch`, showing `home.inviteShareFailed` snackbar on error while keeping cancel/dismiss silent (`src/screens/settings/home.tsx`, `src/i18n/locales/areas/home.{en,vi}.json`). |
| 11 | MINOR | Notification toggle mutation did not invalidate on settle | Added `onSettled` query invalidation while keeping optimistic update + rollback (`src/features/notifications/hooks/use-update-notification-preference.ts`). |
| 12 | Emulator | `/settings/home` rendered blank body in demo guest mode | Rendered read-only `Banner` (`home.demoReadOnly`) for demo homes while hiding invite card and members (`src/screens/settings/home.tsx`, `src/i18n/locales/areas/home.{en,vi}.json`). |
| 13 | Emulator | Clipped `KeyIcon` and wrong handset icon for Sessions on Account | Redrew `KeyIcon` cleanly and added `DevicesIcon` (`src/screens/settings/settings-icons.tsx`); wired `DevicesIcon` into `src/screens/settings/account.tsx`. |
| 14 | Emulator | Disabled switches nearly invisible on white card in Notifications | Removed the double dimming: `SwitchRow` no longer passes `isDisabled` to the switch, so only the row's own pressable opacity dims it; dropped the dead `data-[disabled=true]:opacity-70` class (`src/skin/switch.ts`, `src/components/switch-row.tsx`). |
| 15 | Emulator | Touch targets < 48 dp on Sign-in and Account | Set `size="lg"` (`min-h-12`) on the language switch pills (since replaced by `SegmentedControl`), demo/legal links (`src/screens/auth/sign-in.tsx`), and Sign-out button (`src/screens/settings/account.tsx`). |
| 16 | Emulator | Inconsistent `DetailHeader` vertical offset across Settings sub-screens | Added shared `paddingTop: top + 8` and `pb-2` inside `DetailHeader` (`src/components/detail-header.tsx`) and removed per-screen vertical margins (`src/screens/settings/{index,account,home,notifications,privacy}.tsx`). |
| 17 | Emulator | Blurry upscaled 72x72 Wappi raster on Sign-in | Switched to the 288x288 `playful` Wappi asset at 96 dp (`src/screens/auth/sign-in.tsx`, `src/screens/no-home/index.tsx`). |
| 18 | R2 | Preference race test only asserted `invalidateQueries` | Test now asserts the cached `weekly_summary` ends `false` after two quick toggles; fails when `onSuccess` writes a stale value (`use-update-notification-preference.test.tsx`). |
| 19 | R2 | Dead `data-[disabled=true]:opacity-70` on switch | Removed from `src/skin/switch.ts` and `skin.test.ts`; item 14 reworded. |
| 20 | R2 | `home_read_only` on leave showed the only-owner text | Mapped to new `home.leave.failed`; `last_owner` keeps `home.leave.lastOwner`; test per code (`src/screens/settings/home{,.test}.tsx`, `home.{en,vi}.json`). |
| 21 | R2 / Emulator | Sign-in email field measured 44 dp | `Input` root now `h-12 min-h-12` (border included), asserted in `src/skin/skin.test.ts`; root already had `min-h-12`, so the 44 cause is unverified until re-measured on the emulator. |

## Rulings (R1)

- Ruling: finding 5 (protect removed, `@gluestack-ui/core` 5.0.15 -> 5.0.16) - user-directed on 2026-12-08 ("hạ đi, mà trước đó pull update lại gluestack"); the guard is replaced by the no-inline-`tva` scan in `src/skin/skin.test.ts`; cost if wrong: a vendored part gets edited without a skin entry, caught by that test.
- Ruling: finding 11 (four old work folders marked historical in docs-links) - they describe screens deleted in this change, so their paths are dead by design; cost if wrong: a typo in those four files goes unchecked.
- Base: 7069c31. R1 package snapshot: head af3570f. Fix pass: see git log after af3570f.
- Ruling (R3, final delta since d5f6b20): three departures from spec/mocks were requested by the user on 2026-12-08 after seeing the emulator build: (a) sign-in language control is a short ghost `Button` toggle, not the segmented tab ("ai dùng nguyên cái tab vậy ba"); (b) "Đăng xuất" lives at the foot of the Settings hub, not on Account ("nút đăng xuất nên đẩy ra ngoài"); (c) "Xem thử nhà mẫu" uses `variant="secondary"` instead of `link`. Spec §4.1/§4.5 and the mock templates still show the old form; cost if wrong: a later pass "restores" the spec form.
- R3 Should 2 fixed: `docs/design-system.md` SegmentedControl row no longer says sign-in uses it. R3 Minors fixed: comment/constant spacing in `sign-in.tsx`; guest sign-out test added on the hub (`settings.test.tsx`). Extra: legal footer links no longer wrap and gain an "and" separator.
