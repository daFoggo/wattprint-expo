# Section skeletons

Lane L: it touches almost every screen. The owner asked for it on 2026-12-13 and delegated the calls.

## Problem

Screens wait behind a spinner that replaces whole pages or cards. The web app shows a static shell at once and a
skeleton per tile (the web app's data-fetching doc (wattprint-nextjs, docs/data-fetching.md)).

## Outcome

1. **Static shell first.** Header, title, segmented control, card frames, section labels and rows that need no
   data render on the first frame.
2. **One wait per section.** A section waits only for its own queries. A slow or failed query never hides
   another section.
3. **A skeleton shaped like its section.** Same containers (`Card`, `ListGroup`), spacing and heights, with
   `Bone`s where text, icons and charts go. No shared preset shapes.
4. A spinner stays only inside a pressed button (`ButtonSpinner`).

## Design

- `components/states/skeleton.tsx`: `Skeleton` (pulse and accessibility) and `Bone`. `LoadingState` is removed.
- A skeleton is a small component in the same file as the section it stands for.
- Data stays on `useQuery`. Not `useSuspenseQuery`: a paused (offline) query would suspend forever, and the
  screens already handle paused and error states one by one.
- Error, offline and empty states keep their current behavior.
- Expo has no server rendering, so there is no streamed prerender. The bundle holds the shell, and each query
  fills its own section.

## Areas of concern

- A screen that gates on several queries must not flash an empty state while one of them is pending.
- Persisting the query cache to disk is left to the owner: it stores household data on the phone.

## Check

`scripts/loading-guard.test.ts`, the screen tests, and the emulator with a slowed network.

## Research (2026-12-13)

| Practice | Source | Here |
| --- | --- | --- |
| Each secondary section has its own boundary, so it does not block the main content | [TanStack: prefetching](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching) | done with one `useQuery` per section |
| Suspense queries in one component run in serial; no `enabled`, no `placeholderData` | [TanStack: suspense](https://tanstack.com/query/latest/docs/framework/react/guides/suspense) | why `useQuery` stays |
| Route-level `SuspenseFallback` | [Expo Router: error handling](https://docs.expo.dev/router/error-handling/) | only fires for suspending routes, so not used |
| `onlineManager` and `focusManager` | [TanStack: React Native](https://tanstack.com/query/latest/docs/framework/react/react-native) | already wired |
| `subscribed: isFocused` stops unfocused screens re-rendering | same page | not added: nothing polls, and the release build showed no jank |
| Prefetch what the next screen needs | [TanStack: prefetching](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching) | task 4 |
| React Compiler | [Expo: React Compiler](https://docs.expo.dev/guides/react-compiler/) | already on (`app.json`) |

## Decision added during the build

On the Money tab, when the forecast and the plan both fail, one error block shows and its retry refetches both.
Two identical blocks in one card read as a layout fault, and both sit under the same heading.
