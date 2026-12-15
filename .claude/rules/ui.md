---
paths:
  - 'src/components/**/*.tsx'
  - 'src/screens/**/*.tsx'
  - 'src/screens/layout/**/*.tsx'
  - 'src/features/**/components/**/*.tsx'
  - 'src/app/**/*.tsx'
  - 'src/global.css'
---

# UI: rules an agent must not miss

Source of truth: docs/components.md and docs/design-system.md. Guard tests already fail on hard-coded colours, unsupported Uniwind variants and forbidden imports.

- Generic Expo skills (expo-native-ui, expo-ui, expo-design-system) lose on styling: use Uniwind `className` and the Gluestack parts in `src/components/ui`; no inline-style rule, no new `src/theme/`, no `@expo/ui` for a control Gluestack has.
- Mobbin references (`mobbin:*` skills) inform layout and flow only; tokens, components and copy stay ours. No sign-in or paid plan: continue without it.
- Own components take `ref` as a prop (ESLint bans `forwardRef` outside `src/components/ui`); no `useContext`; use `variant` or `size`, never boolean look props or call-site colour overrides.
- 48 dp touch targets (`min-h-12`); roles and labels on pressables; error text `selectable`.
- Green text and Button fills use `primary-strong`; custom bordered controls use `border-input`.
- Third-party component needing `className`: wrap once with `withUniwind`; non-style colour props use `*ClassName="accent-..."`.
- User-visible strings are i18n keys, same keys in en and vi. `src/app` is routes only; file names are kebab-case.
- Structure (docs/architecture.md): an area's top level holds only `*-screen.tsx`, its UI goes in `components/`, composition of 2+ features used by 2+ areas in `src/screens/layout`; .tsx stays under 300 lines; tests in `__tests__/`.
- Screens with data render the shared empty and error states. Loading is a skeleton per section: the static shell (titles, card frames, rows that need no data) shows at once, each section waits only for its own queries, and its skeleton (`Skeleton` + `Bone`) copies that section's containers and heights. Only what an API call delivers becomes a `Bone`: fixed icons, chevrons, labels, buttons and artwork render for real, outside the pulsing wrapper. No shared preset shapes; a spinner only inside a pressed button. UI changes are checked on the device (AGENTS.md Device verification).
