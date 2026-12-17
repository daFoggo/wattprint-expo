# Components and composition

How we build and use components. Written 2026-10-25 against React 19.3.0, React Native 0.88.2, Uniwind 1.13.0,
`@gluestack-ui/core` 5.0.16, `@gluestack-ui/utils` 5.0.6, `tailwind-variants` (the library under `tva`) as
installed in `node_modules`. Related: [architecture.md](architecture.md) (where components live),
[design-system.md](design-system.md) (tokens, sizes, touch targets), [client-state.md](client-state.md) (state that
a compound component may read), [performance.md](performance.md) (list rows).

Labels: **(verified: ...)** names the file, command or URL that was checked. **(opinion)** is our choice, not proven.

## 1. Source of the rules

The rules follow the Vercel `composition-patterns` skill (MIT, version 1.0.0), published at
<https://github.com/vercel-labs/agent-skills/tree/main/skills/composition-patterns> and installed as
`~/.claude/skills/vercel-composition-patterns` (verified: its SKILL.md and rules files read on 2026-10-25). It has
eight rules; the skill's examples use `TextInput`, so it covers React Native, and we adapt each one to gluestack and Uniwind:

| #   | Skill rule                            | Our adaptation                                                            | Section |
| --- | ------------------------------------- | ------------------------------------------------------------------------- | ------- |
| 1   | `architecture-avoid-boolean-props`    | No boolean mode props; use `variant`/`size` through `tva` or composition  | 3       |
| 2   | `architecture-compound-components`    | Parts share context; gluestack `withStyleContext`/`useStyleContext` is it | 2       |
| 3   | `state-decouple-implementation`       | Only the provider knows where state lives (store, query or `useState`)    | 6       |
| 4   | `state-context-interface`             | Context value is `{ state, actions, meta }`                               | 6       |
| 5   | `state-lift-state`                    | Lift state into a provider so siblings outside the UI frame can read it   | 6       |
| 6   | `patterns-explicit-variants`          | One named component per mode, built on shared parts                       | 3       |
| 7   | `patterns-children-over-render-props` | `children` for structure, render props only when data flows back          | 4, 5    |
| 8   | `react19-no-forwardref`               | `ref` is a prop and `use()` replaces `useContext()` in our own code       | 7       |

The shared `SegmentedControl` leaves the selected value with its caller and reports presses through `onChange`
(verified: `src/components/shared/segmented-control.tsx`). Vendored parts such as `Progress` share styling state through
gluestack's `withStyleContext` and `useStyleContext` (verified: `src/components/ui/progress/index.tsx`).

## 2. Compound parts

A component with several visual parts is a set of exported parts that share one context, not one component with a
prop per part. Existing examples, all vendored gluestack (verified: `src/components/ui/button/index.tsx`,
`modal/index.tsx`, `input/index.tsx`):

- `Button` + `ButtonText` + `ButtonSpinner` + `ButtonIcon` + `ButtonGroup`. `Button` calls
  `withStyleContext(Pressable, 'BUTTON')` and passes `context={{ variant, size }}`; each part reads it with
  `useStyleContext('BUTTON')` and styles itself through a `tva` `parentVariants` block.
- `Modal` + `ModalBackdrop` + `ModalContent` + `ModalHeader` + `ModalBody` + `ModalFooter` + `ModalCloseButton`
  (verified: `src/components/ui/modal/index.tsx`).
- `Actionsheet` + `ActionsheetBackdrop` + `ActionsheetContent`, with `ActionsheetItem` and `ActionsheetItemText` for
  action rows (verified: `actionsheet.test.tsx`).
- `Input` + `InputField` + `InputIcon` + `InputSlot`.

```tsx
<Button onPress={onSubmit}>
  <ButtonText>{t('common.save')}</ButtonText>
</Button>
```

Rule: when you need a spinner, an icon or a second line inside a Button, add it as a child
(`<ButtonSpinner />`, `<ButtonIcon as={...} />`), never as `loading`, `icon` or `subtitle` props
(opinion, from skill rule 2).

## 3. No boolean-prop proliferation, explicit variants

A boolean prop that changes layout or look (`isCompact`, `withBorder`, `isDestructive`) multiplies states and tends to
grow. Use one of:

1. **A named variant or size** declared in `tva`. `Button` has `variant` (`default`, `destructive`, `outline`,
   `secondary`, `ghost`, `link`) and `size` (`default`, `sm`, `lg`, `icon`) (verified: `buttonStyle` in
   `src/components/ui/button/index.tsx`). A destructive button is `variant="destructive"`, not `isDanger`.
2. **A separate component** for a distinct mode, built on shared parts. `OfflineState` is an explicit variant of
   `EmptyState` for a query paused by connectivity: it fixes `title` and defaults `description`, and takes the rest of
   `EmptyState`'s props (verified: `src/components/states/offline-state.tsx`, `states.test.tsx`). A caller never writes
   `<EmptyState isOffline />`.
3. **Composition**: pass different children.

State props that mirror platform or gluestack state are not a violation: `isInvalid`, `isDisabled`, `isOpen` are
interaction state, and `data-[invalid=true]:` styling reads them (verified: `Input` in
`src/components/ui/input/index.tsx`).

### Add a variant

1. Add the key to the `variants` object of the component's `tva` in `src/components/ui/skin/<part>.ts` (and to `parentVariants` blocks of every part that
   reads it: text, icon, spinner), using semantic tokens only.
2. Keep the Android 48 dp touch target: `default`/`sm` `Button` sizes use `min-h-10` with 4 dp vertical `hitSlop`, and `lg`/`icon` use `min-h-12` (`button.test.tsx` asserts it). See [design-system.md](design-system.md).
3. Add a test that the host element receives the class or binding (Uniwind does not resolve classes to numbers
   under Jest; assert whole class tokens, as `button.test.tsx` does).
4. Record the vendored deviation in `README.md` "Decisions" if you edit a file under `src/components/ui/` (the
   48dp sizes and the modal `ZoomIn` edit are recorded there).
5. Update [design-system.md](design-system.md) usage tables in the same commit (see AGENTS.md maintenance rule).

### Size and variants through `tva`, never `className` overrides at call sites

Choose a `variant` or `size`; do not fight a component with `className="h-8 px-2 text-xs"`. `tva` wraps
`tailwind-variants` (verified: `node_modules/@gluestack-ui/utils/lib/esm/nativewind-utils/tva/index.js` imports `tv`),
and a passed `class` replaces conflicting utilities instead of stacking
(verified: `tv({ base: 'bg-background flex-1 p-6' })({ class: 'flex-none p-2' })` returned
`bg-background flex-none p-2` when run in this repo). That is the escape hatch for **layout** the caller owns (`flex-1`,
`w-full`, margins, `self-*`); the repo uses it that way, for example `className` on the state components, whose base is full screen
(`src/components/states/state-style.ts`). Not allowed at a call site: changing height, padding, text size or colour
of a component that has `variant`/`size` for it (opinion; the touch-target rule makes it enforceable in review).

## 4. Children and slots over `label` + `handler` props

When a component shows a variable piece of UI, take it as `children` (or `ReactNode` slots) instead of a prop pair
such as `actionLabel` + `onAction`.

```tsx
// src/components/states/empty-state.tsx (verified): the state does not know what the action is.
type EmptyStateProps = Omit<ViewProps, 'children' | 'className'> & {
  title?: string;
  description?: string;
  className?: string;
  children?: ReactNode; // action slot
};
```

```tsx
// states.test.tsx (verified): the caller decides the action.
<EmptyState title="No data">
  <Button onPress={onPress}>
    <ButtonText>Add</ButtonText>
  </Button>
</EmptyState>
```

Strings that are data (`title`, `description`, `label`) stay props: they are values, not UI, and i18n keys are
resolved by the caller (`t(...)`).

**Known exception, and why.** `ErrorState` takes `onRetry?: () => void` and renders its own retry `Button`
(verified: `src/components/states/error-state.tsx`). It has exactly one action, with fixed copy (`errors.retry`) and
fixed style, used by every data screen and by the root `ErrorBoundary` (`src/screens/route-error`). A slot would make
each caller re-declare the same button. If a second action appears (report, go home), change it to a children slot
like `EmptyState` (opinion).

## 5. Render props only where data flows back

A render prop is right when the parent produces a value the child needs per call (skill rule 7).
Use `renderItem` for FlashList or FlatList because the list supplies the row's `item` and `index`
(verified: `src/screens/wappi/components/chat-list.tsx`).

Do not add `renderHeader`, `renderFooter`, `renderIcon` to our own components; accept children. A value-in, value-out wrapper
(`value`, `onChangeText`, `label`, `placeholder`) has no slots because it has one job.

## 6. Context interface and state placement

If a compound component needs shared state (a composer, a multi-step form, a filter bar), follow skill rules 3 to 5:

```tsx
// Shape of the context value (skill rule `state-context-interface`).
type FilterContext = {
  state: { query: string };
  actions: { setQuery: (query: string) => void };
  meta: { inputRef: React.RefObject<TextInput | null> };
};
const FilterContext = createContext<FilterContext | null>(null);

function useFilter() {
  const value = use(FilterContext); // `use` reads context and may be called conditionally
  if (value === null) throw new Error('Filter parts must be rendered inside <Filter.Provider>');
  return value;
}
```

- Parts read `useFilter()` and never import a store or a query hook. The **provider** is the only place that decides
  whether the state is `useState`, a Zustand store ([client-state.md](client-state.md)) or a TanStack Query result.
- Lift the provider above the parts that need it, not into a global store, unless the state must outlive the screen.
- A compound component that belongs to one feature lives in that feature (`src/features/<name>/components`);
  it moves to `src/components` only by the rule in section 8.

## 7. React 19 specifics

- `ref` is a regular prop in React 19 and `forwardRef` "will be deprecated in a future release"
  (verified: <https://react.dev/reference/react/forwardRef>, fetched 2026-10-25). Our own code does not use
  `forwardRef`: `function Field({ ref, ...props }: Props & { ref?: React.Ref<TextInput> })`. `no-restricted-syntax` in
  `eslint.config.js` bans importing `forwardRef` from `react` outside `src/components/ui`; it does not catch
  `React.forwardRef` (verified: file).
- `use(Context)` replaces `useContext(Context)` and can be called conditionally; it still must run in a component or
  hook (verified: <https://react.dev/reference/react/use>).
- React Compiler is on (`experiments.reactCompiler: true` in `app.json`), so do not add `useMemo`/`useCallback`
  by habit; see [performance.md](performance.md) for the list-prop stability question.

### Vendored code that keeps its upstream API

`src/components/ui/**` is hand-copied from the gluestack-ui Uniwind template and is exempt from the no-`forwardRef`
rule and from the `no-deprecated` lint rule (verified: `ignores: ['src/components/ui/**']` in `eslint.config.js`).
These vendored parts use `forwardRef` (verified: `rg -l forwardRef src/components/ui`):

| File                                  | Components using `forwardRef`                                                                         |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `src/components/ui/actionsheet/index.tsx` | `Actionsheet`, backdrop, content, item, indicator, list, section header and icon parts               |
| `src/components/ui/badge/index.tsx`   | `BadgeText`, `BadgeIcon` (`Badge` is a plain function)                                                |
| `src/components/ui/button/index.tsx`  | `Button`, `ButtonText`, `ButtonSpinner`, `ButtonIcon`, `ButtonGroup`                                  |
| `src/components/ui/card/index.tsx`    | `Card`                                                                                                |
| `src/components/ui/divider/index.tsx` | `Divider`                                                                                             |
| `src/components/ui/heading/index.tsx` | `Heading`, `MappedHeading` (both also wrapped in `memo`)                                              |
| `src/components/ui/icon/index.tsx`    | `Icon`, the icon created by `createIconUI`                                                            |
| `src/components/ui/input/index.tsx`   | `Input`, `InputIcon`, `InputSlot`, `InputField`                                                       |
| `src/components/ui/modal/index.tsx`   | `Modal`, `ModalBackdrop`, `ModalContent`, `ModalHeader`, `ModalBody`, `ModalFooter`, `ModalCloseButton` |
| `src/components/ui/pressable/index.tsx` | `Pressable`                                                                                         |
| `src/components/ui/progress/index.tsx` | `Progress`, `ProgressFilledTrack`                                                                    |
| `src/components/ui/switch/index.tsx`  | `Switch`                                                                                              |
| `src/components/ui/text/index.tsx`    | `Text`                                                                                                |

Vendored `Text` and `Heading` expose typography props such as `bold`, `italic`, `underline` and `isTruncated`.
For example, `Headline` passes `bold` as a weight toggle (verified: `src/components/shared/headline.tsx`). Keep the upstream
API for clean re-copies. Add new files under `src/components/ui` for vendored gluestack parts only.

**Skin layer (`src/components/ui/skin/`).** Visual styling (`tva` blocks and `buttonHitSlop`) for the 13 vendored parts lives in
`src/components/ui/skin/<part>.ts` (verified: `skin.test.ts`). Each vendored `src/components/ui/<part>/index.tsx` imports
its styles from `@/components/ui/skin/<part>` as its single recorded deviation (see `README.md` "Decisions and recorded deviations").
`eslint.boundaries.js` lets only the vendored parts under `src/components/ui` import `src/components/ui/skin`, and `src/components/ui/skin` imports nothing from app layers
(verified: `tests/guards/boundaries.test.ts`). `tests/guards/design-guard.test.ts` scans `src/components/ui/skin` with no hex colours and no
`dark:` colour pairs.

## 8. When to extract a component

Consistent with [architecture.md](architecture.md): extract to shared (`src/components`, `src/lib`) only when
**a second feature needs it, it has a nameable role, and its API is smaller than its implementation**; until then
duplicate. `components` never imports `features`, `screens` or `app` (enforced by `eslint.boundaries.js`).

| Situation                                                        | Do                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------- |
| Used once, inside one screen                                     | Keep it a local function in the screen file              |
| UI of one screen area, or the screen file passes 300 lines       | `src/screens/<area>/components/<thing>.tsx`              |
| Used by several screen areas, and it is one feature's UI         | `src/features/<name>/components/<thing>.tsx`             |
| Used by 2+ screen areas and composes 2+ features                 | `src/screens/layout/<thing>.tsx`                                  |
| No feature data, needed by a second feature, has a role name     | `src/components/<group>/`                                |
| Only style repeated (a container class string)                   | A `tva` next to the components (`state-style.ts`)        |
| Wrapper around a third-party component that needs Uniwind        | `withUniwind` once in one file, reuse (`StyledImage`)    |
| Needs a visual change that `variant`/`size` cannot express       | Add a variant (section 3), not a call-site override      |

Names: kebab-case files with no folder prefix (`features/alerts/components/alert-sheet.tsx` is named for what it
shows); tests in a `__tests__/` folder next to the file ([architecture.md](architecture.md#tests)).

## Shared building blocks

Check this list before you write a new one.

| Need                                   | Use                                  | File                                             |
| -------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| Bottom sheet with title, close, confirm | `BottomSheet`                        | `src/components/shared/bottom-sheet.tsx`         |
| Error / offline / loading of one query | `QueryState`                         | `src/components/states/query-state.tsx`          |
| Pushed screen with its header          | `DetailScreen`                       | `src/components/layout/detail-screen.tsx`        |
| Press-and-hold confirmation            | `HoldButton`                         | `src/components/shared/hold-button.tsx`          |
| Minus / value / plus                   | `NumberStepper`                      | `src/components/shared/number-stepper.tsx`       |
| High / medium / low confidence         | `ConfidenceBadge`                    | `src/components/shared/confidence-badge.tsx`     |
| Image or SF/Material symbol with class | `StyledImage`, `StyledSymbol`        | `src/components/shared/styled-image.tsx`, `styled-symbol.tsx` |
| Safe area with class                   | `SafeArea`                           | `src/components/layout/safe-area.tsx`            |
| App icons not in the vendored set      | `HomeIcon`, `BoltIcon`, ...          | `src/components/shared/icons.tsx`                |
| Online flag                            | `useOnline`                          | `src/hooks/use-online.ts`                        |
| Today in Vietnam, kept fresh           | `useVietnamDay`                      | `src/hooks/use-vietnam-day.ts`                   |
| Vietnam midnight, month before, ms     | `vnMidnight`, `monthBefore`, `DAY_MS` | `src/lib/time.ts`                               |
| One value of a route param             | `firstParam`                         | `src/lib/route-params.ts`                        |

`BottomSheet` is a compound: add `BottomSheetHeader` as a child (and `BottomSheetConfirmAction` as its `trailing`);
its `onClose` and `leadingIcon="back"` replace the close action for a step back (verified: file). `QueryState` shows `ErrorState` on error,
`OfflineState` when a paused query has no data yet, else the `skeleton` prop (verified: file).

### Shared chart, badge and refresh building blocks

Shared pieces reused across multiple feature stages (verified: `src/components/charts/line-chart.tsx`,
`src/components/charts/bar-chart.tsx`, `src/components/ui/skin/badge.ts`, `src/hooks/use-pull-refresh.ts`):

| Part | File | Role and key props |
| --- | --- | --- |
| `LineChart` | `src/components/charts/line-chart.tsx` | `victory-native` line chart (`series`, optional `projected`, `comparison`, `band`, `reference`, `highlightIndex`); `accessibilityLabel` summary and RN `Text` `xLabels` and `formatY` (top and bottom of the scale) outside the canvas. |
| `BarChart` | `src/components/charts/bar-chart.tsx` | Relative bars (`bars`, `accessibilityLabel`) with optional dashed `projected` outline, `used` fill, and optional `target` dashed reference line (bars over `target` turn `warning`). `variant="actual"` uses the primary fill for measured bars. |
| `Badge` (`success`, `warning`) | `src/components/ui/skin/badge.ts` | Status pill variants using `bg-primary/15` + `text-primary-strong` (`success`) and `bg-warning/15` + `text-warning` (`warning`), matching `Banner`. |
| `usePullRefresh` | `src/hooks/use-pull-refresh.ts` | `RefreshControl` `{ refreshing, onRefresh }` around one or more query `refetch` tasks; spinner runs only for user pulls, optional `onError` callback fires once on rejection or `{ isError: true }`. |

## Checklist

- [ ] Parts are children of a parent; no `icon`, `loading`, `subtitle` props where a child works.
- [ ] No boolean prop changes look or layout; a `variant`/`size` in `tva`, or a separate named component.
- [ ] Variable UI arrives as `children`; render props only for list rows, form fields and similar data flow.
- [ ] No `forwardRef` or `useContext` in new code outside `src/components/ui/**`; `ref` is a prop; `use()` reads context.
- [ ] Call sites pass layout classes only, never size, padding, text size or colour overrides.
- [ ] Colours are semantic tokens ([design-system.md](design-system.md)); touch targets are at least 48dp.
- [ ] Shared extraction obeys the second-feature rule; imports obey `eslint.boundaries.js`.
- [ ] A test asserts the new variant or slot; usage tables in `design-system.md` are updated in the same commit.

## Anti-patterns

- `<Button isLoading label="Save" icon={...} />`: boolean and label props instead of `<ButtonSpinner />` and `<ButtonText>`.
- `<EmptyState actionLabel="Add" onAction={add} />`: the state would have to know every action.
- `<Button className="h-8 px-2 text-xs">`: use `size="sm"`; the 48dp floor then still holds.
- A new `renderFooter` prop on one of our components.
- Editing a vendored file for a feature need without recording the deviation in `README.md`.
- `forwardRef` or `useContext` in new non-vendored code.
- Adding `useMemo`/`useCallback` around everything because the compiler's behaviour was not checked.

## Sources

- Vercel composition patterns: <https://github.com/vercel-labs/agent-skills/tree/main/skills/composition-patterns>
  (local copy `~/.claude/skills/vercel-composition-patterns`).
- React `forwardRef`: <https://react.dev/reference/react/forwardRef>; React `use`: <https://react.dev/reference/react/use>.
- gluestack-ui v5 / Uniwind (project decisions): `README.md` "Decisions and recorded deviations".
- Our code: `src/components/ui/**`, `src/components/ui/skin/**`, `src/components/states/**`,
  `src/components/shared/**`, `src/components/charts/bar-chart.tsx`, `src/components/charts/line-chart.tsx`,
  `src/hooks/use-pull-refresh.ts`, `src/screens/money/components/tier-ladder.tsx`.
