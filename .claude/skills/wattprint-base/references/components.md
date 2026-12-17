# Components digest

Use when writing or changing a component, a variant, a ref, or anything under `src/components`. Full rules:
[docs/components.md](../../../../docs/components.md); usage tables: [docs/design-system.md](../../../../docs/design-system.md#6-component-usage).

## Decision matrix

| Need                                     | Pattern                                                                                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spinner, icon or second line in a Button | Child parts (`ButtonSpinner`, `ButtonIcon`, `ButtonText`), never `loading`, `icon`, `subtitle` props                                                                                                    |
| A different look                         | A `variant` or `size` in `tva` (and in every part that reads it), or a separate named component                                                                                                         |
| Layout the caller owns                   | `className` with layout only (`flex-1`, `w-full`, margins), never height, padding, text size or colour                                                                                                  |
| Variable UI inside a component           | `children` or slots; render props only where data flows back (list rows, form fields)                                                                                                                   |
| A ref to a TextInput or Pressable        | `ref` is a regular prop: `function Field({ ref, ...props }: Props & { ref?: React.Ref<TextInput> })`                                                                                                    |
| Reading context                          | `use(Context)`, not `useContext`                                                                                                                                                                        |
| Several parts share state                | A provider owns it (`useState`, a store or a query); parts read `{ state, actions, meta }`. A controlled component like `SegmentedControl` takes the value and reports changes.                         |
| A data chart                             | Container with an `accessibilityLabel` summary; axis labels use RN `Text`. See `src/components/charts/bar-chart.tsx` and `src/screens/money/components/tier-ladder.tsx`.                                |
| A wrapper over a third-party component   | `withUniwind` once in one file                                                                                                                                                                          |
| Multi-step sheet or sheet motion         | `BottomSheet` compound (`BottomSheetHeader` supports `leadingIcon="back"` and `onClose` override); `ActionsheetContent` handles resize animation centrally (`src/components/ui/actionsheet/index.tsx`). |
| Memoisation                              | None by habit: React Compiler is on                                                                                                                                                                     |

## Vendored exception

`src/components/ui/**` is hand-copied gluestack code. It keeps `React.forwardRef` and the upstream API so a re-copy
diffs cleanly; do not convert it piecemeal and record any edit in `README.md` "Decisions and recorded deviations".
All `tva` style blocks for the 13 vendored parts live in `src/components/ui/skin/<part>.ts` (role tokens only, no `dark:` pairs);
each vendored `src/components/ui/<part>/index.tsx` imports its styles from `@/components/ui/skin/<part>` as its single recorded
deviation. New files under `src/components/ui` are only for gluestack parts. Everything else is ours: no `forwardRef`, no `useContext`.

## Never do

- `<Button isLoading label="Save" icon={...} />` or `<EmptyState isOffline />`.
- `<Button className="h-8 px-2 text-xs">` (use `size="sm"`, which is still 48 dp).
- `forwardRef` or `useContext` in non-vendored code (no lint rule catches it today; review does).
- Extract to shared before a second feature needs it.
- Write a second bottom sheet, query state or stepper: see
  [shared building blocks](../../../../docs/components.md#shared-building-blocks).

A new variant also needs a test that asserts the class token (`button.test.tsx` is the model) and an updated usage table in the same commit.
