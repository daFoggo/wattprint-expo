# Wattprint

## What this is

WattPrint's Android app uses Expo SDK 58 and React Native 0.88 with the New Architecture. Use an Android development build for local work.
The app runs React 19.3 on Hermes. Expo Router handles file-based routes. TanStack Query and Zod handle server data.
Zustand and MMKV hold client state, and expo-secure-store holds tokens. Auth uses expo-auth-session and expo-web-browser.
Expo Notifications handles push, and expo-audio handles recording and playback. The UI uses Uniwind with Tailwind CSS 4
and gluestack-ui v5, Reanimated for motion, Skia and victory-native for charts, FlashList for long lists, and i18next for
Vietnamese and English. expo-dev-client is used for Android development builds and EAS for release builds.

The app uses the production WattPrint API and covers the web dashboard's main features. **Now** shows today's overview and recent
activity. **Stats** shows usage by period, standby power, rooms and peer comparisons. **Money** shows bills, forecasts and savings
plans. **Devices** shows usage, runs and forecasts. Device and room costs use the current bill's amount divided by its own kWh.
The alerts inbox supports watches and feedback. Android receives anomaly alerts, price tier changes and weekly summaries through
Firebase Cloud Messaging (FCM). The in-app notification list tracks read state. **Wappi** streams chat over SSE and supports voice
recording, read-aloud and hands-free conversation. When a screen needs more data, `PreviewState` shows a labeled sample.

Sign in with Google or email through Keycloak, or reset your password from the app. Native account settings cover profile,
email, password, sessions, two-factor authentication, Google linking and account deletion. Sensitive actions require step-up
verification. Keycloak handles Google linking, authenticator setup and browser re-sign-in for users with two-factor authentication.
Home settings cover members and invite codes. Privacy settings include a JSON export. The sign-in screen also opens a read-only demo
home without an account. See the [feature inventory](docs/architecture.md#current-features).

## Requirements

- Node >= 22.13 (`.nvmrc`: 22.23.3)
- pnpm 12 (`packageManager`: pnpm@12.14.0)
- JDK 17
- Android SDK, `ANDROID_HOME` set, and a device for the dev build: the physical phone (Pixel 8a, USB debugging, adb serial
  `3C081JEKB17021`) is the verification device; the emulator `Medium_Phone_API_37.0` is an optional fallback
- Windows only: Android SDK CMake 4.x installed (see "Windows long-path workaround")
- Windows only: `LongPathsEnabled=1` (see below)

## Setup

```sh
pnpm install
cp .env.example .env   # optional; see Environment
pnpm android           # expo run:android: builds and launches the dev build
```

`pnpm start` starts Metro for an already installed dev build.

## Done commands

```sh
pnpm check           # lint (max-warnings 0) + typecheck (expo customize tsconfig.json && tsc) + jest
pnpm format:check    # prettier --check
npx expo-doctor      # all checks must pass
pnpm android         # then verify on the phone (screenshot + logcat with no E ReactNativeJS lines)
```

Verification device: the physical phone. Forward Metro with `adb -s 3C081JEKB17021 reverse tcp:11094 tcp:11094`, then relaunch via the
dev-client deep link with `adb -s 3C081JEKB17021 shell "am start -p com.dafoggo.wattprint.dev -a android.intent.action.VIEW -d 'wattprint-dev://?__expo_url=http%3A%2F%2Flocalhost%3A11094&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'"`. Each build has its own scheme (`wattprint-dev://`, `wattprint-preview://`, `wattprint://`), so sign-in returns to the build that asked.
Emulator fallback (optional): use `adb -s emulator-5554` and `10.0.2.2:11094` in the deep link; emulator builds are x86 and the
phone is ARM, so an x86 apk does not install on the phone.

Device check (debug app id `com.dafoggo.wattprint.dev`): start Metro, relaunch the app, take a screenshot
(`adb -s 3C081JEKB17021 exec-out screencap -p`) and read `adb -s 3C081JEKB17021 logcat -d ReactNativeJS:V *:S`; there must be no `E` lines.

## Shared documentation

- [wattprint-backend](https://github.com/daFoggo/wattprint-backend) owns the API. It is five services (account, energy, copilot, notification, text2sql) behind one Envoy gateway, which verifies the tokens; text2sql is not routed by Envoy (copilot calls it inside the stack). `http://localhost:21093/docs` shows the energy service's schema only.

## Structure

```
.github/workflows/ci.yml        CI: install --frozen-lockfile, format:check, check, expo-doctor
.husky/                         pre-commit (lint-staged), commit-msg (commitlint)
.claude/skills/wattprint-base/  project skill (tracked): SKILL.md router, references/ digests of docs/, evals/evals.json
docs/architecture.md            feature-slice architecture and import rules
docs/data-fetching.md           data layer rules, choices, open decisions
docs/components.md              composition rules, variants, vendored UI exceptions
docs/design-system.md           tokens, contrast, type, spacing, Android and accessibility rules
docs/client-state.md            homes of state, Zustand + MMKV stores, persist, logout, tests
docs/performance.md             lists, images, startup, Hermes/React Compiler, bundle, measuring
docs/design-system/             v2 mock: screens (index.html), gallery, DESIGN.md (Vietnamese)
docs/superpowers/               HANDOFF.md (gates, standing rules), specs/, reports/, backlog/
plugins/with-android-cmake-dir.js   config plugin, see Windows long-path workaround
tests/guards/boundaries.test.ts       proves the import-boundary lint (eslint.boundaries.js)
tests/guards/uniwind-guard.test.ts   guards Uniwind native pitfalls
tests/guards/design-guard.test.ts    guards hard-coded colours and dark: colour pairs
tests/guards/guard-utils.ts          file walker and source scanner shared by the guard tests
scripts/contrast-report.js      prints WCAG contrast ratios for the tokens in src/global.css
tests/guards/contrast.test.ts        runs those contrast pairs in Jest
tests/guards/docs-links.test.ts      guards docs: relative links, backticked repo paths, skills named in AGENTS.md
tests/guards/config-guard.test.ts    guards config (no web, no template leftovers, Metro/Uniwind wiring)
scripts/app-identity.js|.test.ts  env => application id suffix; eas.json assertions (app-config.test.ts covers app.config.ts)
src/app/                        routes only: _layout.tsx (ErrorBoundary, auth guard), +not-found.tsx, (auth) sign-in and forgot-password, (app) Stack for detail routes and flat (tabs) routes
src/skin/                       design-system `tva` style definitions for the 13 vendored gluestack parts (role tokens only, no `dark:` pairs)
src/components/ui/              gluestack-ui v5 components (hand-copied): actionsheet, badge, button, card, divider, heading, icon, input, modal, pressable, provider, progress, switch, text
src/components/                 shared: screen-header, detail-header, round-icon-button, segmented-control, floating-tab-bar
src/features/profile/           backend-backed slice: profile, native account settings, sessions, step-up, hooks
src/features/auth/              sign-in error mapping, guest detection and hooks
src/screens/now/                Now tab
src/screens/wappi/              Wappi chat tab
src/screens/not-found/          not-found screen (used by +not-found.tsx)
src/screens/route-error/        error screen (used by the root ErrorBoundary)
src/hooks/                      shared hooks
src/components/states/          loading, empty, error, offline and sample preview components
src/lib/                        wiring: http + errors, auth + session, query-client, online-manager, nav and tab bar themes, storage (MMKV), format
eslint.boundaries.js            import boundary rules (tested by tests/guards/boundaries.test.ts)
src/stores/                     Zustand stores (preferences, persisted; auth status, in memory)
src/i18n/                       i18next setup and locales/{en,vi}.json
src/env.ts                      zod-validated EXPO_PUBLIC_* env
src/global.css                  Tailwind + Uniwind entry and theme variables
src/uniwind-types.d.ts          generated by Metro, committed (fresh clones typecheck)
app.config.ts, app.json, eas.json, metro.config.js, eslint.config.js, jest.setup.ts
```

`android/` is generated by prebuild and git-ignored.

## Environment

`src/env.ts` validates `EXPO_PUBLIC_APP_ENV` (`development` | `preview` | `production`, default
`development`) and optional `EXPO_PUBLIC_API_URL` (the Envoy gateway, with the `/api/v1` prefix, default `https://api-wattprint.ript.vn/api/v1`) and
`EXPO_PUBLIC_KEYCLOAK_URL` (the Keycloak realm URL, default `https://auth-wattprint.ript.vn/realms/wattprint`; it must equal the
API's `KEYCLOAK_ISSUER`, so set both only for a local stack with its own issuer) and `EXPO_PUBLIC_LANDING_URL` (terms and
privacy links on sign-in, default `https://wattprint-web.vercel.app`) at startup. `EXPO_PUBLIC_*` values are inlined into the
bundle and are never secret. Read them only through static dot access (`process.env.EXPO_PUBLIC_X`),
as `src/env.ts` does; destructuring or bracket access is not inlined.

## Pinned versions

Resolved from `pnpm-lock.yaml` (`pnpm list --depth 0`).

| Package                        | Version | Package                    | Version          |
| ------------------------------ | ------- | -------------------------- | ---------------- |
| expo                           | 58.1.2  | uniwind                    | 1.13.0           |
| react-native                   | 0.88.2  | tailwindcss                | 4.3.3            |
| react                          | 19.3.0  | @gluestack-ui/core         | 5.0.16           |
| expo-router                    | 58.0.35 | @gluestack-ui/utils        | 5.0.6            |
| expo-dev-client                | 58.0.22 | @tanstack/react-query      | 5.104.5          |
| react-native-reanimated        | 4.7.1   | zustand                    | 5.0.16           |
| react-native-worklets          | 0.13.0  | react-native-mmkv          | 4.3.2            |
| react-native-gesture-handler   | 3.3.0   | react-native-nitro-modules | 0.37.1           |
| react-native-screens           | 4.31.0  | @shopify/flash-list        | 2.3.2            |
| react-native-safe-area-context | 5.11.1  | expo-notifications         | 58.1.11          |
| react-native-svg               | 15.16.0 | expo-secure-store          | 58.0.4           |
| zod                            | 4.6.7   | expo-localization          | 58.0.5           |
| i18next                        | 26.5.6  | react-i18next              | 17.1.4           |
| typescript                     | 6.0.3   | eslint                     | 9.39.5           |
| prettier                       | 3.9.10  | jest / jest-expo           | 30.5.2 / 58.0.16 |
| @testing-library/react-native  | 14.1.0  | husky / lint-staged        | 9.1.7 / 17.6.0   |
| @commitlint/cli                | 21.2.4  | eas-cli (global)           | 25.3.0           |
| @shopify/react-native-skia     | 2.14.0  | victory-native             | 42.0.1           |
| @expo/html-elements            | 58.0.3  | expo-audio                 | 58.0.12          |
| expo-auth-session              | 58.0.20 | expo-web-browser           | 58.1.0           |

## Uniwind native rules

Uniwind skips, without any warning, every class it cannot translate on native. Pitfalls:

- Unsupported variants are silently ignored: `placeholder:`, `hover:`, `focus-visible:`, `before:`/`after:`, `web:`, `group-*` (Pro), `data-[hover=true]`. Use `data-[focus|active|disabled|invalid=true]:` states.
- Non-style colour props (TextInput placeholder/cursor/selection, ActivityIndicator `color`, Switch track and thumb, and Svg/Lucide icons used directly) need the `{prop}ClassName` binding with an `accent-` class, e.g. `placeholderTextColorClassName="accent-muted-foreground"`; `text-*` in `className` does not reach them. The gluestack `Icon`/`ButtonIcon` take their colour from `text-*` (verified on device).
- A third-party component needs `withUniwind` once, in one file, then is reused (`StyledUIIcon` in `src/components/ui/icon`).
- `tests/guards/uniwind-guard.test.ts` fails on unsupported classes inside string literals, on missing colour bindings on `ActivityIndicator`, `TextInput` and the gluestack `UISwitch` (track; the vendored `Switch` also binds the off track and thumb), and on importing `Switch` from `react-native` outside `src/components/ui`. It does not check Svg/Lucide icons.

## Decisions and recorded deviations

**Android text bounds.** `plugins/with-android-text-bounds.js` sets `android:useBoundsForWidth` to false:
on Android 15+ the last word of a content-sized `<Text>` was clipped. Remove it on React Native 0.89
(facebook/react-native#58280). Needs a prebuild and a native build.

**Package manager and linker.** pnpm with `nodeLinker: hoisted` in `pnpm-workspace.yaml`. With the isolated
linker, `.pnpm/<name@ver_hash>` paths pushed CMake/ninja paths over 260 characters and the
`react-native-screens` / `react-native-worklets` native builds failed. `allowBuilds` marks
`unrs-resolver` and `@parcel/watcher` as not built (optional; prebuilt binaries are used).

**Windows long-path workaround.** Even with hoisting, the default NDK CMake 3.22.1 ninja is not long-path
aware (`Filename longer than 260 characters` in `rngesturehandler_codegen_autolinked_build`; `subst` did not
help). `plugins/with-android-cmake-dir.js` (registered in `app.json`) runs only on Windows (or with `WATTPRINT_FORCE_CMAKE_DIR=1`; on other platforms and EAS it does nothing, because forcing CMake 4 can break old CMakeLists) and writes `cmake.dir=<ANDROID_HOME>/cmake/<4.x>`
into `android/local.properties` on prebuild (picks the highest CMake >= 4.0, one line, no duplicates; warns
only if none is installed or `ANDROID_HOME` is unset). It runs **only on prebuild**: an existing `android/`
is not re-processed, so delete `android/` or run `npx expo prebuild --platform android` after changing it.
Requirements: `LongPathsEnabled=1` (`HKLM\SYSTEM\CurrentControlSet\Control\FileSystem`), SDK CMake 4.x
(4.1.2 used), JDK 17, `ANDROID_HOME` set.

**Skia and CMake 4.x.** Skia's `CMakeLists.txt` declares `cmake_minimum_required(VERSION 3.4.1)`, which CMake 4.x rejects
(verified: `node_modules/@shopify/react-native-skia/android/CMakeLists.txt`). Local Android builds with SDK CMake 4.x need
`CMAKE_POLICY_VERSION_MINIMUM=3.5` in the environment of `pnpm android` (PowerShell:
`$env:CMAKE_POLICY_VERSION_MINIMUM='3.5'`; bash: `export CMAKE_POLICY_VERSION_MINIMUM=3.5`). Do not change the plugin or Gradle for it.

**victory-native is pinned to 42.0.1.** 43.x peers on the unscoped `react-native-skia >=2.15.1`, which installs a second
Skia copy next to `@shopify/react-native-skia` (verified: `npm view victory-native@43.0.1 peerDependencies`). Expo SDK 58 pins
`@shopify/react-native-skia` 2.14.0 (verified: `node_modules/expo/bundledNativeModules.json`), and 42.0.1 peers on
`@shopify/react-native-skia >=2.6.0 <3.0.0` (verified: `node_modules/victory-native/package.json`). Upgrade trigger: when Expo bumps
Skia to >=2.15.1, use 43.x. Risk: victory 42 uses the deprecated gesture-handler `Gesture` builder (verified:
`node_modules/victory-native/dist/cartesian/CartesianChart.js`); RNGH 3.3.0 still exports it and its `GestureDetector` falls back to
`LegacyGestureDetector` (verified: `node_modules/react-native-gesture-handler/lib/module/v3/detectors/GestureDetector.js`). 42's peer range
has no upper bound for RNGH, so pnpm will not warn when RNGH removes it. Details: `docs/superpowers/backlog/2026-10-26-victory-native-43-upgrade.md`.

**Line endings.** `.gitattributes` has `* text=auto eol=lf`. The machine's global `core.autocrlf=true`
produced CRLF checkouts, while Prettier requires LF.

**Folders.** Library wiring lives in `src/lib`, `src/stores` and `src/i18n`; `src/app` holds routes only.

**Styling vs the expo-native-ui skill.** That skill prefers inline styles and the `Color` API; this project deliberately
styles with Uniwind classes and semantic tokens (the design-system skill says never to add a second system). The
navigation theme is built from the same tokens (`src/hooks/use-nav-theme.ts`).

**Error boundaries.** Only the root layout exports `ErrorBoundary`, so a render error replaces the whole app
with the error screen. Per-tab `ErrorBoundary` exports in the tab layouts are a later refinement.

**gluestack-ui.** The CLI is not used. `gluestack-ui init --uniwind` (5.0.3) forces NativeWind v4 when
`android/` exists (it then classifies the app as a library; gluestack's docs support `--uniwind`, so this is not a deliberate Uniwind gap: the CLI misclassified this project, cause not found; verified: <https://gluestack.io/ui/docs/home/getting-started/cli> and this history) and installs alpha `core`/`utils`, downgrades
uniwind, tailwindcss and safe-area-context, and rewrites Metro/Babel config. All of that was reverted. The
components (provider, icon, button, input, modal) were hand-copied from the CLI's cached Uniwind template with
stable `@gluestack-ui/core` 5.0.16 and `@gluestack-ui/utils` 5.0.6; web variants were not copied. Later added from the same template: card, switch, badge, progress, heading, text, pressable, divider (`heading` needs `@expo/html-elements`; `box`, `hstack`, `vstack`, `avatar` and alpha parts were not copied; the copied files were converted from CRLF to LF and formatted with Prettier; duplicate imports from `@gluestack-ui/utils/nativewind-utils` were merged for lint). Deviations from upstream: `switch` drops `web:cursor-pointer`, `disabled:cursor-not-allowed` and the `ring-indicator-primary` class (no such token) and binds `trackColorOnClassName="accent-primary"`, `trackColorOffClassName="accent-input"`, `thumbColorClassName="accent-switch-thumb"` on the native Switch (token `--switch-thumb`, white in both themes, registered in `src/global.css`; ratios in `docs/design-system.md` section 2) (Uniwind types it as `className?: never`); `badge` destructive text and icon use `text-destructive-foreground` (upstream `text-white`) and reuse `StyledUIIcon` from `@/components/ui/icon`; `heading` and `text` drop the `highlight` variant (`bg-yellow-500`, a palette class) and `text` `isTruncated` uses `line-clamp-1` (upstream `web:truncate`; Uniwind maps it to `numberOfLines` through `WebkitLineClamp`, `truncate` would be a no-op on native; verified: `node_modules/uniwind/dist/common/components/native/Text.js`). `heading` and `text` use `font-heading`, `font-body` and `tracking-sm`, which are not defined in `src/global.css`, so Uniwind drops them (verified: grep of `src/global.css` and `src/components/ui`); `pressable` base is `data-[disabled=true]:opacity-40` only (`data-[focus-visible=true]` classes are banned by `tests/guards/uniwind-guard.test.ts`). `divider` is unchanged; `card` and `progress` were restyled on 2026-10-26 (`bg-card rounded-3xl`, `bg-primary-strong`). Of the vendored boolean props our code passes only `bold`. For the original five parts, three edits: `Input` is `min-h-12` (upstream `min-h-9`) and is a filled `bg-secondary rounded-2xl` field with a transparent `border-2` (see `docs/design-system.md`); every `Button` size has at least `min-h-12` (48 dp Android touch target; upstream uses `min-h-8`/`min-h-9`/`min-h-10`/none, see the
comment in `src/components/ui/button/index.tsx`); and `opacity: 0` removed from the modal `ZoomIn` `withInitialValues`: Reanimated builds ZoomIn's initial values from transform keys only, so the `opacity` key was ignored (and `tsc` rejected the type); removing it is a runtime no-op. Do not run
`gluestack-ui add` or `init` blindly, and use no alpha components (Tabs, Table, BottomSheet, Calendar,
DateTimePicker, Skeleton, Grid, Liquid Glass, Image Viewer).

**Skin layer deviation (vendored UI).** All `tva` style definitions for the 13 vendored gluestack parts live in
`src/skin/<part>.ts` (button, input, text, heading, card, badge, switch, progress, modal, actionsheet, divider,
pressable, icon) using role tokens only (no `dark:` colour pairs; scanned by `tests/guards/design-guard.test.ts`). The
one recorded deviation in vendored `src/components/ui/<part>/index.tsx` is importing its styles (and `buttonHitSlop`
for 40 dp visible / 48 dp touch-target buttons) from `@/skin/<part>` instead of defining `tva` blocks inline.
Upgrading a vendored part is a re-copy plus replacing the inline `tva` blocks with the `@/skin/<part>` import.

**Web packages.** `react-native-web` and `react-dom` are direct dependencies only because they are required
peers (
eact-native-web: gluestack core/utils;
eact-dom: react-native-web) and `npx expo-doctor` flags
them otherwise. Recorded exception: they are never imported under `src/` (guarded by
`tests/guards/config-guard.test.ts`) and there is no web config, script or output.

**Other kept or added items.** `expo-symbols` is kept (SDK 58 NativeTabs needs it for `md` icons, and the Android `FloatingTabBar` draws its icons with it).

**Wappi and sheets.** Static Wappi PNGs are rendered from the web avatar by the
[render script](docs/work/2026-12-05-mobile-full-mock/render-wappi.mjs). The Wappi tab uses the original image colours
(verified: `src/app/(app)/(tabs)/_layout.tsx`). Route sheets use Expo Router `formSheet` (verified: `src/app/(app)/_layout.tsx`).
The stable gluestack Actionsheet is hand-copied for in-screen actions. The panel anchors to the bottom and uses the
existing Reanimated fade-in. Gluestack core handles the overlay and drag. The copy reuses `StyledUIIcon` and uses
semantic panel and overlay tokens. It drops web-only states and palette highlighting, and adds safe-area padding and
48 dp action targets. [Upstream Uniwind template](https://github.com/gluestack/gluestack-ui/blob/main/apps/starter-kit-expo-uniwind/components/ui/actionsheet/index.tsx).
`Progress` adds `size="lg"` (12 dp thick). The default `md` is still 8 dp.
`@types/node` is added with `"types": ["jest", "node"]` (the guard test uses `fs`/`path`). `lightningcss` is
not pinned (no build error). Dev dependencies are added with `pnpm add -D` because
`npx expo install ... -- --dev` misplaced packages on Windows. `.prettierignore` also ignores `.superpowers`.
`src/uniwind-types.d.ts` is eslint-ignored (generated).

**Lint overrides.** `eslint.config.js` adds the import boundaries, the type-aware `no-deprecated` rule and a
`forwardRef` import ban (both outside `src/components/ui`), and ignores generated files and `.claude/worktrees`. ESLint is 9.x because Expo's lint bootstrap selects `^9`;
pnpm warns it is deprecated.

**Typecheck output.** `expo customize tsconfig.json` prints "Generating: tsconfig.json" on every `pnpm typecheck`
run; it is informational output, not a warning.

**Theme and env at runtime.** The gluestack provider receives `mode` from the preferences store (default `system`; see
`src/stores/preferences-store.ts` and `src/app/_layout.tsx`), which also drives `Uniwind.setTheme`. An invalid `EXPO_PUBLIC_*` env makes the app throw at startup (red screen) by design.

**Jest setup** (`jest.setup.ts`): mocks `react-native-nitro-modules` (MMKV is in-memory under Jest), polyfills
`window.screen` (react-aria), and
`transformIgnorePatterns` allows ESM packages (gluestack, uniwind). RNTL 14 is async: await
`renderHook`, `act`, `unmount`, `fireEvent`.

**Install and runtime warnings (recorded, not hidden).**

- pnpm "ignored build scripts" (global eas-cli install): `dtrace-provider@0.8.8`, `protobufjs@7.6.6`; not approved.
- Gradle "Doing a slower copy instead" hard-link messages (store on another drive): harmless.
- After a relaunch through the dev-client deep link, expo-router can log two `E ReactNativeJS` lines
  ("configured linking in multiple places" / "multiple navigation containers"); not seen on plain launches in
  later runs. Not a build/test warning.

**EAS and identifiers.** `eas.json` has `development` / `preview` / `production` profiles, each setting
`EXPO_PUBLIC_APP_ENV` and pinning `node` (22.23.3, equals `.nvmrc`) and `pnpm` (12.14.0, equals `packageManager`);
both are documented build-profile fields (docs.expo.dev/eas/json). No build has been run and no credentials
exist. `eas.json` assertions live in `tests/guards/app-identity.test.ts`.

Identifiers: the base identifier is `com.dafoggo.wattprint`, chosen as `com.<owner>.wattprint` (owner `dafoggo`).
It is cheap to change only until the first `eas build` / credentials exist. `app.json` holds the production id
for `android.package` and `ios.bundleIdentifier`; `app.config.ts` appends a suffix from `EXPO_PUBLIC_APP_ENV`
(`scripts/app-identity.js`), so the three builds coexist on a device:

| Env (profile) | Application id                  | Display name              |
| ------------- | ------------------------------- | ------------------------- |
| development   | `com.dafoggo.wattprint.dev`     | `Wattprint (development)` |
| preview       | `com.dafoggo.wattprint.preview` | `Wattprint (preview)`     |
| production    | `com.dafoggo.wattprint`         | `Wattprint`               |

`google-services.json` (FCM) is gitignored, so EAS cloud builds do not receive it. Upload it once per environment as a
file variable; `app.config.ts` reads its path from `GOOGLE_SERVICES_JSON` and falls back to the local file:
`eas env:create --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive`
(repeat with `--environment production`). Without it the build succeeds but push notifications are off.
Testers' Android build: `eas build -p android --profile preview` gives an installable `.apk` (internal distribution) with
a download link and QR code.

Local `pnpm android` runs with the default env (`development`), so the local debug app is
`com.dafoggo.wattprint.dev` (use it in `adb shell pm list packages`, `am force-stop`, `monkey -p`). Each has its own URL
scheme (`wattprint-dev`, `wattprint-preview`, `wattprint`), so Keycloak's redirect opens the build that asked. The `extra.eas.projectId` (`b6012f6d-0fc1-4b6d-ad59-5451b11a3f70`) was added by hand to `app.json` before login (the
dynamic `app.config.ts` prevents `eas init` from writing it); after login `eas init` reported the project already linked and
wrote `owner` (`dafoggo`, matches `eas whoami`) to `app.json`. `eas config --platform android --profile <profile> --non-interactive`
resolves for all three profiles. The display name changes the native app label on prebuild.
`vi` is the second locale (`supportedLocales: en, vi`).

**CI.** `.github/workflows/ci.yml` (checkout@v7, setup-node@v7, pnpm/action-setup@v6) runs `pnpm format:check`, `pnpm check` and
`npx expo-doctor` on push and pull request.

Sign-in stays OIDC code + PKCE in the system browser: no native password form and no native Google SDK (native Google needs
Keycloak 26.6 or later). Reasons: [research](docs/work/2026-12-05-mobile-native-auth/research.md).

App icon, splash and notification icon use the web logo (house with three circuit dots, emerald `#0A9B54`),
drawn by `scripts/brand-icons.py` into `assets/images/`. Rerun the script after a logo change.

## Open items

Open items (persistence spike, per-tab ErrorBoundary, production-env build check,
first-frame theme flash, design-system findings, victory-native 43 upgrade) are listed in `docs/superpowers/backlog/`. The backlog note `2026-10-25-auth-session-store.md` is out of date: auth is done.

Accepted without action (owner decision): `vi` stays as the second locale; pnpm 12.14.0 support on EAS build images stays
unverified until the first `eas build`.

Resolved: license is `UNLICENSED` (private); choose a licence if the repo becomes public. No LICENSE file.
`claude-config-summary.md` (personal Claude config) is no longer tracked and is git-ignored, but it remains in the
history of earlier commits.
