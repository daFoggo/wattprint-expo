# Design system

Tokens, type, spacing, Android rules, component usage and accessibility for this app. Written 2026-10-25 against
Expo SDK 58.1.4, React Native 0.88.2, React 19.3.0, Uniwind 1.13.0, Tailwind CSS 4.3.3, `@gluestack-ui/core` 5.0.16,
`react-native-reanimated` 4.7.1. Related: [components.md](components.md) (composition and variants),
[architecture.md](architecture.md), [client-state.md](client-state.md) (the theme preference store),
[performance.md](performance.md). Theme changed 2026-10-26: Sense-style tonal surfaces (grey page, white flat cards, no
border or shadow) and the Emerald green primary. The visual source is the v2 mock in
[design-system/](design-system/DESIGN.md): `index.html` screens, `gallery.html` components, `DESIGN.md` tokens
and reasons.

Labels: **(verified: ...)** names the file, command or URL checked. **(opinion)** is our choice or advice, not proven.
This project styles with Uniwind classes and semantic tokens only; there is no second styling system and no
design-token TypeScript file (verified: `src/global.css` is the single source; `README.md` "Decisions").

## 1. Tokens

Source: `src/global.css`. Each token is a space separated RGB triple defined twice, in `:where(.light, .light *)` and
`:where(.dark, .dark *)` inside `@layer theme`, and mapped to a Tailwind colour by `@theme inline`
(`--color-primary: rgb(var(--primary))`), so `bg-primary`, `bg-primary-strong`, `text-primary-foreground`, `border-border`, `accent-primary`
and `bg-overlay/50` all exist (verified: `src/global.css`). `Uniwind.setTheme` switches the block
(verified: <https://docs.uniwind.dev/theming/basics.md>). Values below are copied from the file.

| Token                    | Light RGB       | Dark RGB        | Intended use (and where it is used today)                                      |
| ------------------------ | --------------- | --------------- | ------------------------------------------------------------------------------ |
| `background`             | 244 244 244     | 15 20 18        | Page, grey so white cards stand out (`bg-background` on every screen root; loading, empty and error states have none of their own) |
| `foreground`             | 14 32 25        | 242 245 243     | Primary text (`text-foreground`)                                               |
| `card`                   | 255 255 255     | 24 31 28        | Flat raised surface: Card, list rows (`bg-card`, no border, no shadow)         |
| `card-foreground`        | 14 32 25        | 242 245 243     | Text on `card` (defined; no class uses it yet, `text-foreground` is equal)     |
| `popover`                | 255 255 255     | 24 31 28        | Menus and popovers (defined; unused)                                           |
| `popover-foreground`     | 14 32 25        | 242 245 243     | Text on `popover` (defined; unused)                                            |
| `primary`                | 10 155 84       | 22 160 90       | Bright green for shapes only: Progress track tint, chart bars, cursor and spinner (`accent-primary`). Not for small text |
| `primary-strong`         | 6 122 70        | 43 212 125      | Default Button and Badge fill, Progress fill, link text; the only green for small text |
| `grid`                   | 101 142 208     | 139 170 224     | Blue chart segment and medium-power device icon |
| `neutral`                | 134 141 137     | 110 117 113     | Grey chart segment |
| `weather-<mood>`         | Tailwind 600    | Tailwind 400 (snow 300) | Weather card glyph (`accent-`) and its `/15` tint; moods clear, night, clouds, rain, storm, snow, mist, same palette as the web card (decorative, no text on it) |
| `primary-foreground`     | 255 255 255     | 4 33 15         | Text and icons on `primary-strong`                                             |
| `secondary`              | 236 238 237     | 34 43 39        | Secondary Button fill, Input fill (`bg-secondary`)                             |
| `secondary-foreground`   | 14 32 25        | 242 245 243     | Text on `secondary`                                                            |
| `muted`                  | 236 238 237     | 34 43 39        | Quiet fills: image placeholder, pressed row (`active:bg-muted`)                |
| `muted-foreground`       | 101 108 104     | 142 152 147     | Secondary text, input placeholder and icon (`text-muted-foreground`)           |
| `accent`                 | 232 235 233     | 34 43 39        | Pressed or hover fill of outline and ghost Buttons                             |
| `accent-foreground`      | 14 32 25        | 242 245 243     | Text on a pressed outline Button                                               |
| `destructive`            | 200 40 30       | 255 122 112     | Destructive Button fill, error text (`text-destructive`), invalid input border |
| `destructive-foreground` | 255 255 255     | 250 250 250     | Text on a destructive Button                                                   |
| `border`                 | 224 227 225     | 44 54 49        | Dividers and outline Button border (`border-border`); decorative, not 3:1      |
| `input`                  | 133 141 137     | 100 110 105     | Switch off track (`bg-input`), outline Button dark fill tint (`dark:bg-input/[0.045]`) |
| `ring`                   | 6 122 70        | 43 212 125      | Focused Input border (`data-[focus=true]:border-ring`)                         |
| `overlay`                | 0 0 0           | 0 0 0           | Modal backdrop (`bg-overlay/50`)                                               |
| `switch-thumb`           | 255 255 255     | 255 255 255     | Switch thumb (`bg-switch-thumb`)                                           |

Surface rule (opinion, from the Sense app measured on 2026-10-24): depth comes from the step from `background` to `card`,
never from a border or shadow. Non-colour radius tokens (`--radius-s: 8px`, `--radius-m: 12px`, `--radius-l: 16px`,
`--radius-xl: 24px`) are defined in `src/global.css` `@theme`, mirroring `docs/design-system/tokens.css` (Allo only
are bundled by the `expo-font` plugin in `app.json`; the `--font-*` tokens name them). Cards are `rounded-3xl` (24 dp), Buttons are pill (`rounded-full`,
40 dp visible with 4 dp vertical `hitSlop` for a 48 dp target; `lg` 48 dp), and Inputs are `rounded-2xl` (16 dp).

Rules:

- Use only these token class names for colour: `bg-*`, `text-*`, `border-*`, `accent-*` (non-style colour props such as
  `ActivityIndicator`, see `README.md` "Uniwind native rules"). No hex, `rgb()`, `hsl()` or palette classes
  (`bg-red-500`). Enforced by `tests/guards/design-guard.test.ts` across `src/` (including `src/components/ui/skin/`) for hex colours in a colour position, colour functions (`rgb()`, `hsl()`, `color-mix()`, ...), literal values of `*Color` style props (`color: 'white'`) and `dark:` colour pairs;
  palette classes are not guarded (opinion: add if they appear).
- No `dark:` colour pairs outside `src/components/ui` (the tokens already switch, and `src/components/ui/skin/` uses role tokens only). The guard allows `dark:` pairs only
  under `src/components/ui/` (vendored upstream code). One `rgb(` template is
  allow-listed in `src/lib/nav-theme.ts`: the exact literal `rgb(${parts.join(', ')})`, which turns a token triple into the CSS
  colour React Navigation needs.
- Never put `text-destructive-foreground` on a solid `bg-destructive` in dark: that pair is 2.77:1 (section 2). The Button
  avoids it with `dark:bg-destructive/60`.
- A custom control drawn with a border (checkbox, select) uses `border-input` (3:1); `border-border` is for dividers only
  (decorative). The `Input` is the exception: a filled `bg-secondary` field with a transparent resting border, like Sense; see
  the known limit in section 2.
- Green: use `bg-primary-strong` / `text-primary-strong` for a Button fill or any text; `bg-primary` is for shapes (its white
  text pair is 3.60:1 and fails the 4.5:1 text rule).
- To change a colour, edit the triple in both blocks in `src/global.css`, add or update the pair in `PAIRS` in
  `scripts/contrast-report.js`, and re-run `node scripts/contrast-report.js` (section 2); `tests/guards/contrast.test.ts` must pass.
  Do not add a token for one screen (opinion).
- The navigation theme reads `--background`, `--foreground`, `--primary`, `--card`, `--border` through `useCSSVariable`
  (verified: `src/hooks/use-nav-theme.ts`), so header and tab chrome follow the tokens.
- The app icon, splash and notification icon use the WattPrint logo. `scripts/brand-icons.py` generates the assets
  referenced by `app.json`.

## 2. Contrast

Computed on 2026-10-25 with `node scripts/contrast-report.js` (committed; reads the triples from `src/global.css`,
WCAG 2.x relative luminance, ratio `(L1 + 0.05) / (L2 + 0.05)`). Thresholds: 4.5:1 for normal text, 3:1 for large text
(18 pt, or 14 pt bold) and for non-text UI parts
(verified: <https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html> for text,
<https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html> for UI components).

| Pair (foreground on background)       | Kind | Light       | Dark        |
| ------------------------------------- | ---- | ----------- | ----------- |
| `foreground` on `background`          | text | 15.41 pass  | 16.94 pass  |
| `card-foreground` on `card`           | text | 16.94 pass  | 15.28 pass  |
| `popover-foreground` on `popover`     | text | 16.94 pass  | 15.28 pass  |
| `primary-foreground` on `primary-strong` (Button, Badge) | text | 5.41 pass | 8.80 pass |
| `primary-strong` on `background`      | text | 4.92 pass   | 9.58 pass   |
| `primary-strong` on `card`            | text | 5.41 pass   | 8.64 pass   |
| `primary-strong` on `primary/15` over `card` (success Badge, Banner) | text | 4.53 pass | 7.08 pass |
| `warning` on `warning/15` over `card` (warning Badge, Banner) | text | 4.60 pass | 7.37 pass |
| `secondary-foreground` on `secondary` | text | 14.54 pass  | 13.26 pass  |
| `accent-foreground` on `accent`       | text | 14.11 pass  | 13.26 pass  |
| `destructive-foreground` on solid `destructive` | text | 5.56 pass | not used; n/a in script |
| `muted-foreground` on `background`    | text | 4.90 pass   | 6.26 pass   |
| `muted-foreground` on `muted`         | text | 4.62 pass   | 4.89 pass   |
| `destructive` on `background`         | text | 5.05 pass   | 7.32 pass   |
| `destructive-foreground` on `destructive/60` over `background` (dark Button) | text | n/a | 5.36 pass |
| `destructive-foreground` on `destructive/60` over `card` | text | n/a | 5.06 pass |
| `destructive-foreground` on `destructive/50` over `background` (dark Button pressed) | text | n/a | 6.69 pass |
| `muted-foreground` on `input/30` over `background` (older dark Input pair, still checked) | text | n/a | 4.60 pass |
| `foreground` on `input/30` over `background` | text | n/a | 12.46 pass |
| `foreground` on `input/4.5` and `input/7.5` over `background` (dark outline Button fill, pressed) | text | n/a | 16.35 / 15.93 pass |
| `muted-foreground` on `card`          | text | 5.39 pass   | 5.64 pass   |
| `primary` on `background`             | ui   | 3.28 pass   | 5.50 pass   |
| `primary` on `card` (chart bars, Switch track) | ui | 3.60 pass | 4.96 pass |
| `grid` on `card`                      | ui   | 3.32 pass   | 7.13 pass   |
| `neutral` on `card`                   | ui   | 3.40 pass   | 3.55 pass   |
| `primary-strong` on `primary/20` over `card` (Progress fill on its track) | ui | 4.27 pass | 6.55 pass |
| `switch-thumb` on `primary` (Switch thumb on the on track) | ui | 3.60 pass | 3.38 pass |
| `switch-thumb` on `card` (thumb next to its card, dark only) | ui | n/a | 16.78 pass |
| `switch-thumb` on `input` (thumb on the off track) | ui | 3.40 pass | 5.28 pass |
| `input` on `background` (Switch off track) | ui | 3.10 pass | 3.52 pass |
| `input` on `card`                     | ui   | 3.40 pass   | 3.18 pass   |
| `ring` on `background`                | ui   | 4.92 pass   | 9.58 pass   |
| `ring` on `card`                      | ui   | 5.41 pass   | 8.64 pass   |
| `ring` on `secondary` (focused Input border against its fill) | ui | 4.64 pass | 7.50 pass |
| `destructive` on `secondary` (invalid Input border against its fill) | ui | 4.77 pass | 5.73 pass |

**Known limit (Input):** like Sense, the Input is a filled `bg-secondary` field without a resting border, so the field
against `card` or `background` is about 1.1:1 and does not meet 3:1 for the control boundary (WCAG 1.4.11). It is
carried by the always-visible label and placeholder, the 48 dp height and the focus border (4.64:1 light, 7.50:1 dark). This is
an accepted design trade-off (opinion); to restore a 3:1 boundary give the Input `border-input` again. Light thumb on `card` is
1.00 (white on white): the track carries the state there (verified: `node scripts/contrast-report.js`, 2026-10-26).

Before the 2026-10-26 theme change (same script): `primary` was near-black grey (23 23 23) with 17.93:1 on `background`, the
Input drew `border-input` and `ring` was 64 / 212. The green `primary` is only 3.60:1 against white, so small text and Button
fills moved to `primary-strong` (5.41:1) and `primary` stayed for shapes. `border` is still a divider token and not a checked pair.

The script (`node scripts/contrast-report.js`) also composites alpha classes over their parent token, which is how
`bg-destructive/60` renders; rows with "over" use that. It models only the pairs listed in `PAIRS`. The table is measured;
the reading below is opinion.

- Dark `destructive-foreground` on **solid** `destructive` is not rendered: the dark destructive Button is
  `bg-destructive/60` (5.36:1 over `background`, 5.06:1 over `card`, 6.69:1 pressed at `/50`). Rule: never put
  `text-destructive-foreground` on a solid `bg-destructive` in dark.
- `muted-foreground` on `muted` now passes (4.62:1 light), so the old "keep it off `muted`" rule is lifted for short text.
- `KNOWN_FAILURES` in the script is empty. The invalid Input border (`border-destructive`) is 4.77:1 / 5.73:1 against the field.
- `tests/guards/contrast.test.ts` runs the script's pairs in Jest: any pair below its threshold fails, except the labelled
  known failures, and a known failure that starts passing fails too (stale entry).
- The input placeholder is `muted-foreground` on `bg-secondary`; that pair is not checked by the script.

## 3. Type

Uniwind resolves Tailwind's `text-*` sizes; Tailwind v4 defines `text-xs` 12px, `text-sm` 14px, `text-base` 16px,
`text-lg` 18px, `text-xl` 20px, `text-2xl` 24px, `text-3xl` 30px with line heights 16, 20, 24, 28, 28, 32, 36 px
(verified: <https://tailwindcss.com/docs/font-size>; React Native treats these as scalable units, see section 6).
No custom font or `--text-*` token is defined (verified: `src/global.css`).

| Role                  | Classes in use                                               | Seen in                                        |
| --------------------- | ------------------------------------------------------------ | ---------------------------------------------- |
| Screen title          | `text-foreground text-3xl font-bold`, `text-2xl font-bold`    | `AppHeader` `title`, `ScreenHeader`, `screens/not-found` |
| Section or card title | `text-foreground text-lg font-semibold`                      | state titles, modal title         |
| Row title, list body  | `text-foreground text-base font-semibold`, `text-base`       | list rows                   |
| Secondary text        | `text-muted-foreground text-sm` (`text-center` in states)    | descriptions, banners            |
| Button label          | `text-base` (`text-xs` for `size="sm"`), colour from variant | `ButtonText`                                   |
| Error or helper       | `text-destructive text-sm` with `accessibilityLiveRegion`    | inline field errors and error states |

Headings carry `accessibilityRole="header"` (verified: `empty-state.tsx`, `error-state.tsx`).
Use these roles; add a new one only after a second screen needs it (opinion).

## 4. Spacing, radius, size

No spacing token exists beyond Tailwind's scale (4 px steps). Used as:

| Tier | Class        | Use                                                    |
| ---- | ------------ | ------------------------------------------------------ |
| tight | `gap-1`     | title + subtitle inside a row or field                 |
| base | `gap-2`, `gap-3` | siblings in a form or row; state container `gap-3` |
| loose | `gap-4`, `p-6`, `px-6` | stacked controls on a screen, state container padding |
| gutter | `px-4`, `py-3` | list and row horizontal gutter 16 dp, vertical 12 dp |

Radius: `rounded-3xl` Card (24 dp), `rounded-full` Button, `rounded-2xl` Input (16 dp); `rounded-md` for image thumbnails. Do not add arbitrary values
(`w-[320px]`, `p-[13px]`) (opinion; not guarded). Screens use `bg-background flex-1` as root and
`contentContainerClassName` on scroll views (verified: `src/screens/now/now-screen.tsx`).

## 5. Android rules

- **Touch targets: 48dp minimum**
  (verified: <https://support.google.com/accessibility/android/answer/7101858>: "a width and height of at least 48dp").
  `Button` enforces it: `default` and `sm` are 40 dp visible (`min-h-10`) with 4 dp vertical `hitSlop`, `lg` is `min-h-12`, `icon` is `min-h-12 min-w-12`; Tailwind `h-12` is
  48 dp (verified: `src/components/ui/skin/button.ts`, `button/index.tsx`, `button.test.tsx`). `ModalCloseButton` uses `min-h-12 min-w-12`
  (verified: `src/components/ui/skin/modal.ts`). A pressable row sets its own `min-h-12`; do not rely on content height (see Pressable). `Input` is `min-h-12` (48 dp; tested in `input.test.tsx`).
  **Known gap:** `InputSlot` has no minimum size (verified: `input/index.tsx`); no screen uses a slot yet.
- **Dark mode:** the preference is `system | light | dark` in `usePreferencesStore`; the root layout calls
  `Uniwind.setTheme(usePreferencesStore.getState().theme)` at module load, before the first render (comment in
  `src/app/_layout.tsx`), and `GluestackUIProvider` calls `Uniwind.setTheme(mode)` in `useLayoutEffect` (verified: both
  files). Choosing `light` or `dark` also sets React Native's color scheme so native `Alert`/`Modal` match; `system`
  follows the device (verified: <https://docs.uniwind.dev/theming/basics.md>). `app.json` has `userInterfaceStyle: automatic`.
  Whether the first release frame flashes the wrong theme is open (backlog, "T4").
- **Status bar:** `<StatusBar style="auto" />` from `expo-status-bar` in the root layout (verified: `src/app/_layout.tsx`).
- **Safe areas:** on iOS `NativeTabs` handles the tab bar bottom inset; on Android a tab screen ends its content with
  `useTabBarInset()` (`src/hooks/use-tab-bar-inset.ts`) so the floating bar never covers it. `AppHeader`, `ScreenHeader` and `DetailHeader` add the top inset with
  `useSafeAreaInsets` (see "Headers and tab bar" in section 6).
- **Predictive back** is off (`predictiveBackGestureEnabled: false`, verified: `app.json`).
- **Keyboard:** set `keyboardShouldPersistTaps="handled"` on scroll views that contain inputs (opinion).

## 6. Component usage

Detailed composition rules: [components.md](components.md). The components are vendored gluestack v5 under
`src/components/ui` skinned by `src/components/ui/skin/<part>.ts` (verified: `README.md`, `skin.test.ts`).

### Button

| Need                   | Use                                                                            |
| ---------------------- | ------------------------------------------------------------------------------ |
| Main action            | `<Button><ButtonText>...</ButtonText></Button>` (`variant="default"`, pill `rounded-full`, 40 dp visible + 4 dp vertical `hitSlop` = 48 dp target) |
| Selected toggle option | `variant={selected ? 'default' : 'outline'}` plus `accessibilityState={{ selected }}` |
| Dangerous action       | `variant="destructive"` (`bg-destructive`)                                     |
| Secondary, quiet       | `secondary`, `outline`, `ghost`, `link`                                        |
| Compact in a toolbar   | `size="sm"` (40 dp visible + 4 dp vertical `hitSlop` = 48 dp target); `size="lg"` (48 dp); icon only: `size="icon"` (48 dp) with `accessibilityLabel` |
| Busy                   | add `<ButtonSpinner />` as a child; its colour follows the variant             |
| Layout in a row        | `className="flex-1"` only                                                      |

Disabled looks like `opacity-40` through `data-[disabled=true]`. Label text is always a `ButtonText` child (an i18n key).

### Actions: size, hierarchy, icons

- Use the default Gluestack button size for screen actions and keep every touch target at least 48 dp wide and tall.
  Reserve `sm` for dense rows and `lg` for a standalone call to action. Align controls in the same group.
- Use at most one primary (`variant="default"`) action per screen. Use `outline` for secondary actions and
  `ghost` for Cancel and Back. Confirm destructive actions before proceeding, and state what will be lost.
- Use the shared `actionIcons` map in `src/components/states/error-state.tsx` for familiar actions. Add new familiar
  icons there once and reuse them. Put `ButtonIcon` before the label, and use consistent icons across peer actions.
  Cancel, Save and actions without a familiar icon use text alone. Give every icon-only action a translated
  accessibility label.
- Use one segmented row for a small set of mutually exclusive choices. Expose the active selection to assistive
  technology, and allow the segments to wrap at large text sizes.
- Align stacked sections to the same column and padding. Show each action and title once. Put rare and
  destructive actions last.
- For every screen backed by asynchronous data, use the shared loading, error and empty states wherever those
  outcomes are possible. Follow the [data fetching rules](data-fetching.md#rules) for offline and refresh states.

### Input

`Input` (frame) + `InputField` (the `TextInput`) + optional `InputIcon`/`InputSlot`. The frame is a filled `bg-secondary`
`rounded-2xl` field with a transparent `border-2`; focus shows `border-ring`. Pass `isInvalid` for the error border
and render the error text below with `selectable` and `accessibilityLiveRegion="polite"`.
Always set `accessibilityLabel` or `aria-label` on `InputField`.
Placeholder, cursor and selection colours come from `*ClassName` bindings already inside `InputField`; do not pass
`placeholderTextColor`.

### Headers and tab bar

The signed-in Stack hides native headers (`<Stack screenOptions={{ headerShown: false }}>`, verified:
`src/app/(app)/_layout.tsx`). Which header a screen uses:

| Screen                        | Header         | What it draws (verified: the file named)                                        |
| ----------------------------- | -------------- | ------------------------------------------------------------------------------- |
| Now, Stats, Money, Devices    | `AppHeader`    | home name, inbox button (unread dot), settings avatar, optional large `title` (`src/screens/layout/app-header.tsx`) |
| Wappi                         | `ScreenHeader` | large title, optional subtitle and action (`src/screens/wappi/components/screen-header.tsx`) |
| Pushed screens                | `DetailHeader` | back button, optional centred title, trailing slot (`src/components/layout/detail-header.tsx`); `DetailScreen` wraps it in the page frame |

All sit on `bg-background` with no blur, border or shadow. The back button is a `RoundIconButton` (48 dp, `bg-card`)
(verified: `src/components/shared/round-icon-button.tsx`). The native large title is iOS only, so Android draws its own.
Jest has a global Reanimated mock in `jest.setup.ts` (the official mock does not load without the native worklets
runtime).

The tab bar follows the iOS 26 floating bar (verified: `src/app/(app)/(tabs)/_layout.ios.tsx`, `_layout.tsx`):

- **iOS:** the system `NativeTabs`, icons only (`Label hidden`, which still names the tab for VoiceOver).
  `useTabBarTheme` (`src/hooks/use-tab-bar-theme.ts`, pure part `src/lib/tab-bar-theme.ts`) passes token colours as
  props, read with `useCSSVariable` like `use-nav-theme`. Not run on a device yet (no iOS build).
- **Android:** Material has no floating tab bar, so the layout uses expo-router JS `Tabs` with `FloatingTabBar`
  (`src/screens/layout/floating-tab-bar.tsx`): a `bg-card` capsule 296 x 52 dp with a shadow, icons only, the selected tab
  on a `bg-muted` capsule 40 dp tall that slides there in 150 ms (not under reduced motion), centred at `max(safe-area bottom, 16)` dp. Nothing is drawn behind it, so content
  scrolls visibly under and around it, and it does not change while scrolling. It is hidden while the keyboard is up.

The tabs are Now, Stats, Wappi, Money and Devices. The Wappi tab uses a static PNG with original colours. Everywhere
else Wappi is animated: `src/components/shared/wappi-avatar/wappi-avatar.tsx` draws the web's character file with
`@bible-strong/avatar-core` and react-native-svg, and `src/components/shared/wappi-avatar/moods.ts` picks the state like the web does.
A `live` avatar keeps moving, the others settle after 3 s; reduced motion shows one still face.

### Modal

`Modal isOpen onClose` > `ModalBackdrop` + `ModalContent` (`bg-popover`, radius 28 dp, `p-6`, `gap-4`) > `ModalHeader` (title `Text` with `accessibilityRole="header"` and
a `ModalCloseButton` with `accessibilityLabel`, 48 dp) + `ModalBody` + `ModalFooter` (verified: `src/components/ui/skin/modal.ts`). Sizes
`xs` to `full`, default `md`. Use for short confirmations; a full-screen task is a route, not a modal (opinion).

### Actionsheet

Use `Actionsheet isOpen onClose` with `ActionsheetBackdrop` and `ActionsheetContent` (`bg-popover`, top radius 24 dp, 32 x 4 dp grabber) for choices within a screen.
For a sheet with a title, close and confirm use `BottomSheet`
([components.md](components.md#shared-building-blocks)), not this frame by hand.
Give content an accessibility label and put each action in an `ActionsheetItem` (56 dp tall) with `ActionsheetItemText`.
Use `ActionsheetScrollView` for a list that exceeds the panel height
(verified: `src/components/ui/skin/actionsheet.ts` and `actionsheet.test.tsx`).
`ActionsheetContent` animates height changes with Reanimated `LinearTransition` (`220 ms`, `ReduceMotion.System`) in
`src/components/ui/actionsheet/index.tsx` so multi-step or dynamic sheets resize smoothly without per-sheet
animation boilerplate.

### Icon

`<Icon as={CloseIcon} size="md" />`; sizes `2xs`, `xs`, `sm`, `md` (18 px), `lg`, `xl`; colour from `text-*` on the icon
(`text-foreground` default) (verified: `icon/index.tsx` and the README note that gluestack `Icon` takes colour from
`text-*`). Inside a Button use `ButtonIcon`. An icon-only control needs an `accessibilityLabel` on its pressable.
`Svg`/Lucide icons used directly need `withUniwind` and are not guarded.

### State components

| Situation                              | Component                    | Notes                                                           |
| -------------------------------------- | ---------------------------- | --------------------------------------------------------------- |
| First load, nothing cached             | `Skeleton` per section       | `progressbar` role, label from i18n; shaped like the section    |
| Loaded, zero rows                      | `EmptyState` (+ children)    | title, optional description, action as children                 |
| Failed, nothing cached                 | `ErrorState`                 | message from `errorMessage`, `selectable`, polite live region, retry |
| Query paused offline, nothing cached   | `OfflineState`               | variant of `EmptyState`                                         |
| One query not ready (the three above)  | `QueryState`                 | pass the query and its skeleton                                 |
| Failed or paused refresh with cached data | banner text, not a state  | a text banner with `accessibilityLiveRegion="polite"` (example feature removed 2026-10-26) |

A skeleton stands only for what an API call delivers. Icons, chevrons, fixed labels, fixed buttons and
artwork ship with the app: render them for real, outside the pulsing `Skeleton`.

Full screen by default; pass `className="flex-none p-2"` to embed (verified: `state-style.ts`). Data rules:
[data-fetching.md](data-fetching.md).

### Card, Heading, Text, Divider

`Card` is `bg-card rounded-3xl` (no border, no shadow); `size="default"` is `p-4 gap-3`, `size="sm"` is `p-3 gap-3`
(verified: `src/components/ui/skin/card.ts`). The dashboard and list screens use `size="sm"`. `Heading` takes `size` and
carries `accessibilityRole="header"` at the call site; `Text` takes `size` (`2xs` to `3xl`) and class colour tokens
(`text-muted-foreground`). `Text` `isTruncated` maps to `line-clamp-1`; it is not used by our code and was not exercised on a
device (verified: `README.md` "gluestack-ui"; opinion: wrap long names). `Divider` is `h-px bg-border`
and no screen uses it yet (verified: grep of `src` outside `components/ui`).

### Switch and switch rows

The whole row is the control: a `Pressable` with `accessibilityRole="switch"`, `accessibilityState={{ checked, disabled }}`,
`accessibilityLabel` and `min-h-12`, containing a `Switch` wrapped in a `View` with `pointerEvents="none"` and
`importantForAccessibility="no-hide-descendants"`, so TalkBack sees one node and the `Switch` is only an indicator
(opinion). `Switch` is drawn by us (`src/components/ui/switch/index.tsx`), not the native control, because Android
cannot take the gallery shape: a 52 x 32 track (`bg-primary` on, `bg-input` off) with a 24 dp `bg-switch-thumb`
thumb that slides 20 dp. Classes are in `src/components/ui/skin/switch.ts`.

A row is disabled only when it cannot be used (guest, offline, missing data), never because a save is in flight:
dimming for a save made every row flash. Ignore or queue the extra tap in the handler instead.

### Badge

`Badge variant="default | secondary | destructive | outline | success | warning"` (`rounded-full`) with a `BadgeText` child (`text-sm font-semibold`, sentence case); `success` (`bg-primary/15`, `text-primary-strong`) and `warning` (`bg-warning/15`, `text-warning`) reuse the same semantic tint pairs as `Banner`. Put them on a `Card` only: on `background` the light theme falls below 4.5:1 (verified: `src/components/ui/skin/badge.ts`).

### Progress

`<Progress value={n}><ProgressFilledTrack /></Progress>` takes a 0–100 percentage. The default `md` track is 8 dp thick
and `size="lg"` is 12 dp. The track uses `bg-muted` and the fill uses `bg-primary`
(verified: `src/components/ui/skin/progress.ts`). Guard the calculation when the total is zero (opinion).

### Pressable

`Pressable` (the gluestack part) has only a disabled opacity in its base; a pressable row sets its own `min-h-12` (48 dp) at
the call site. Do not rely on content height for the target.

### Energy chart (victory-native)

Provide an `accessibilityLabel` summary on the chart container and render axis labels as React Native `Text` outside
the Skia canvas so they follow the font scale (opinion). Token colours are read via `useCSSVariable` and converted by
`toCssColor` (verified: `src/components/charts/line-chart.tsx`, `src/screens/now/components/device-mix.tsx`).

Away periods shade `BarChart` and `LineChart` through `rangeBands` (`bg-muted`, text "Vắng nhà"). A label is hidden, never cut, when its band is narrower than the text or starts within a quarter of the chart of the previous label. One line under a history chart explains the band; only the power chart adds that the hours are excluded from the usual. When away spans cover half or more of the power chart, a neutral away badge replaces the vs-usual badge. The now tab does the same for today, from Vietnam midnight to the reading. Plan charts also mute away days and leave them out of the sums (verified: `src/components/charts/range-bands.tsx`, `src/screens/stats/components/power-chart-card.tsx`, `src/screens/now/now-screen.tsx`, `src/features/plan/presentation.ts`).

### Shared design components

Sheets, steppers and confidence badges: [components.md](components.md#shared-building-blocks).

| Component | Parts and props | Usage |
| --- | --- | --- |
| `ListGroup` / `ActionRow` / `InfoRow` | `icon?`, `leading?`, `title`, `subtitle?`, `value?`, `trailing?: 'chevron' \| 'none' \| ReactNode`, `size?: 'default' \| 'tall'`, `tone?: 'default' \| 'warning' \| 'danger'`; `ActionRow` adds `onPress`, `disabled?` | Grouped rows in a `bg-card rounded-3xl` card with full-width soft `Divider`s (`bg-border/60`); 56 dp (`tall` 64 dp). `ActionRow` is a `button` with a chevron and an edge-to-edge `bg-accent` pressed fill; without `onPress` (and not `disabled`) it draws as the static `InfoRow`. |
| `Avatar` | `initials`, `tone?: 'default' \| 'me'` | 40 dp circle (`bg-muted` default; `me` uses tinted primary). |
| `Banner` | `tone: 'info' \| 'success' \| 'warning' \| 'error'`, `icon?`, `children` | Inline status strip (`rounded-2xl`). `error` uses solid `bg-destructive` and `role="alert"`; other tones use `accessibilityLiveRegion="polite"`. |
| `FormField` | `label?`, `error?`, `hint?`, `children` | Wraps `Input` with label above and `selectable` `text-destructive` error (or `hint`) below, linking the error `nativeID` via `accessibilityHint`. |
| `BottomSheetHeader` | `title`, `closeLabel`, `onClose?`, `leadingIcon?`, `trailing?` | Header part of `BottomSheet`; `leadingIcon="back"` swaps close for a back chevron on multi-step sheets, and `BottomSheetConfirmAction` is passed as `trailing`. |
| `ChoiceGroup` / `ChoiceItem` | `icon?`, `selected` | Mutually exclusive choice tiles; selected uses tinted primary fill + check, never a border. |
| `RadioRow` | `title`, `subtitle?`, `selected`, `onPress` | Full-row selectable radio option with trailing radio indicator. |
| `SwitchRow` | `title`, `subtitle?`, `value`, `onValueChange`, `disabled?` | Full-row accessible switch (`accessibilityRole="switch"`, `min-h-12`). |
| `ConfirmDialog` | `title`, `body`, `confirmLabel`, `tone?: 'default' \| 'danger'`, `onConfirm`, `onCancel` | Short confirmation built on `Modal`; required before destructive actions. |
| `HoldButton` | `label`, `holdingLabel`, `onConfirm`, `isDisabled?`, `busy?`, `holdMs?` (default 1200) | Press-and-hold destructive confirmation (`h-12`, `bg-destructive`) for irreversible actions such as `stop_plan`; a tap does nothing, and a screen reader's `activate` action confirms at once (`src/components/shared/hold-button.tsx`). |
| `SnackbarHost` / `showSnackbar` | `showSnackbar(text, action?)` (`useSnackbarStore`; `action` is one `{label, onPress}` button such as Undo), `SnackbarHost` (`aboveTabBar?`) | Polite live-region toast (`bg-foreground`, `text-background`, `rounded-xl`) auto-hiding after 4 s; mounted in `(app)` and `(auth)` layouts above the tab bar or bottom safe area. |

### Dashboard components

A control that has a design-system part (segmented, switch, choice, list row, sheet header) must use it; hand-made look-alikes are removed.

| Component | Usage |
| --- | --- |
| `Headline` and `HeadlineEm` | A 24 dp accessible heading. Pass `HeadlineEm` to i18n `Trans` as the inline `em` part. |
| `EyebrowCard` | A labeled card: an 18 dp semibold `primary-strong` title in sentence case. Pass `href` to add the chevron action; its 48 dp target overhangs the row so the 32 dp circle sits on the card edge, centred on the title. |
| `SectionLabel` | The label above a `ListGroup`: 14 dp semibold `muted-foreground`, sentence case. No uppercase labels anywhere (user decision 2026-12-11). |
| `SegmentedControl` | A controlled tab list: a 48 dp `bg-muted` pill track holding 40 dp options (selected = `bg-card`). Give it the current value and handle `onChange`. The sign-in language toggle is a deliberate exception: a short ghost `Button` that switches to the other language (user decision 2026-12-08). |
| `StackBar` and `Legend` | A proportional bar and matching legend. Use the same tone for a segment and its legend entry. |
| `BarChart` | Relative heights with an optional dashed projection (`projected`), `used` fill, and optional `target` dashed reference line (bars exceeding `target` turn `warning`). Use `variant="actual"` to fill measured bars with `primary` alongside projected data. Pass translated labels and a chart summary. |
| `LineChart` | `victory-native` line chart with subtle area fill, optional dashed `projected` continuation, `comparison` series, `band` (`neutral` or `primary`), dashed `reference` line, `highlightIndex` marker, outside `Text` axis labels, and an `accessibilityLabel` summary. |
| `TierLadder` | Tariff tiers with used and forecast markers. Pass translated marker labels and a chart summary. |
| `DeviceIcon` | A decorative Material symbol. Use `lg` on a detail screen and show the device name nearby. The colour says how much power the appliance type draws, from a fixed table in the component (no fetch): `weather-clear` amber 1 kW and up, `primary-strong` under 100 W, `grid` blue for the rest. Red (`destructive`) is only for severe alerts. |

(verified: `src/components/shared/headline.tsx`, `src/components/shared/eyebrow-card.tsx`, `src/components/shared/section-label.tsx`, `src/components/shared/segmented-control.tsx`,
`src/components/charts/stack-bar.tsx`, `src/components/charts/bar-chart.tsx`, `src/components/charts/line-chart.tsx`,
`src/screens/money/components/tier-ladder.tsx`, `src/components/shared/device-icon.tsx`.)

## 7. Motion

- Reanimated 4.7.1 is installed and used in the gluestack Modal (`FadeIn`/`FadeOut` backdrop, `ZoomIn`/`FadeOut`
  content, 200 ms) (verified: `modal/index.tsx`).
- Actionsheet (`src/components/ui/actionsheet/index.tsx`) uses Reanimated `SlideInDown` (280 ms) / `SlideOutDown`
  (220 ms) and `LinearTransition` (220 ms) with `Easing.bezier(0.32, 0.72, 0, 1)` on the sheet panel plus
  `FadeIn`/`FadeOut` (200 ms) on the backdrop, each with `.reduceMotion(ReduceMotion.System)` (verified:
  `src/components/ui/actionsheet/index.tsx`). **Not verified:** toggling system "Remove animations" on Android
  with an animated sheet.
- Reanimated animations default to `ReduceMotion.System`; with reduced motion on, `withTiming`/`withSpring` jump to the
  end value, and entering/keyframe/layout animations jump to their end state while exiting ones are skipped. For
  layout animations the page says to set it per animation (for example `BounceIn.reduceMotion(ReduceMotion.System)`).
  `useReducedMotion` returns the setting read at app launch and does not update during the session
  (verified: <https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/>,
  <https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/>).
- **Not verified:** whether the modal's `FadeIn.duration(200)` honours the system setting without an explicit
  `.reduceMotion(...)`. Test on the phone with "Remove animations" before claiming it (open doubt).
- Guidance (opinion): animate opacity and transform only; keep durations short (the modal uses 200 ms); never carry
  meaning by motion alone; check `expo-animation` skill before adding gestures or sheets.
- A dev-only showcase screen that renders every token, variant and state is **out of scope** here and a good future item
  (backlog).

## 8. Accessibility

- **Roles:** `accessibilityRole="header"` on titles, `button` on pressable rows, `progressbar` on the loading indicator
  (verified: states). `accessibilityRole` values `button`, `header`, `link` (external only; use `button` for
  in-app navigation), `tab`, `switch` are valid; `role` takes precedence if both are set
  (verified: <https://reactnative.dev/docs/accessibility>).
- **Labels:** if a touchable has no `accessibilityLabel`, TalkBack reads its child text; icon-only controls and images that
  are decoration need one or `accessible={false}` (give the row one full label and hide the thumbnail).
- **Live regions:** `accessibilityLiveRegion` `polite` for changing status and errors; `assertive` interrupts and is for
  urgent cases only (verified: <https://reactnative.dev/docs/accessibility>; used in `error-state.tsx`).
- **State:** expose selection with `accessibilityState={{ selected }}`, disabled with `accessibilityState`/`isDisabled`.
- **Font scaling:** `allowFontScaling` defaults to `true` and follows the system text size; `maxFontSizeMultiplier` caps it
  (verified: <https://reactnative.dev/docs/text>). Nothing in `src` sets either, so text scales without limit. Do not
  fix text heights (`h-*`) on text containers; use `min-h-*` so large text does not clip (opinion). Test the largest
  system font size on the phone for a new screen (done for the four tabs at 2.0 on 2026-10-26).
- **Selectable text:** error text is `selectable` (project rule in `AGENTS.md`).

## Checklist

- [ ] Only token classes for colour; `tests/guards/design-guard.test.ts` passes (via `pnpm check`).
- [ ] New or changed token: both theme blocks edited, the pair added to `PAIRS`, `node scripts/contrast-report.js` re-run and
      `tests/guards/contrast.test.ts` green; table in section 2 updated.
- [ ] A custom bordered control uses `border-input`, never `border-border`; green text and Button fills use `primary-strong`.
- [ ] Every pressable is at least 48 dp tall and wide, including inputs and icon buttons (or the gap is recorded).
- [ ] A tab screen starts with `AppHeader`; a scrolling tab screen ends with `useTabBarInset()`; tab bar colours come from tokens.
- [ ] Titles have `accessibilityRole="header"`; icon-only controls have a label; status text has a live region.
- [ ] Text uses a type role from section 3; no fixed heights on text containers.
- [ ] Looked at light and dark on the phone (see AGENTS.md "Device verification").
- [ ] Animations use opacity or transform, are short, and reduced motion was considered.
- [ ] A new variant or state updates the usage tables here in the same commit.

## Anti-patterns

- `bg-[#fff]`, `style={{ color: '#333' }}`, `bg-red-500`, `rgb(...)` in a class: use a token.
- `bg-white dark:bg-black`: the tokens already switch themes.
- `placeholder:`, `hover:`, `focus-visible:`, `group-*`: silently ignored on native (see `README.md`).
- `className="h-8 px-2 text-xs"` on a Button instead of `size`/`variant`.
- `bg-primary` under small or white text (3.60:1): use `bg-primary-strong`.
- Passing `placeholderTextColor` or `color` props instead of `*ClassName="accent-..."` bindings.
- Meaning carried only by colour (a red border without error text).
- `h-10` on a container of text (clips with a large system font).

## Sources

- Our code: `src/global.css`, `src/components/ui/**`, `src/components/states/**`, `src/hooks/use-nav-theme.ts`,
  `src/app/_layout.tsx`, `scripts/contrast-report.js`, `tests/guards/design-guard.test.ts`, `tests/guards/uniwind-guard.test.ts`.
- Uniwind theming: <https://docs.uniwind.dev/theming/basics.md>.
- Tailwind font size: <https://tailwindcss.com/docs/font-size>.
- Android touch target: <https://support.google.com/accessibility/android/answer/7101858>.
- WCAG contrast: <https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html>,
  <https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html>.
- React Native accessibility and Text: <https://reactnative.dev/docs/accessibility>, <https://reactnative.dev/docs/text>.
- Reanimated accessibility: <https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/>,
  <https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/>.
