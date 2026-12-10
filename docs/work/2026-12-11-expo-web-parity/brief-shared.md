Repo: D:\Dev_Projects\project-wattprint\wattprint-expo (edit only this repo). Read AGENTS.md, CLAUDE.md,
.claude/rules/, REVIEW.md, docs/design-system.md, docs/components.md first and obey them: test first, kebab-case, no new
dependency, tokens only, smallest complete change. Do not commit. Do not ask questions: decide and note why.

Build the shared pieces of section 6 of docs/work/2026-12-11-expo-web-parity/ux.md that later stages reuse (read the
screens in section 5 that use them for the exact needs):
1. src/components/line-chart.tsx: LineChart on the chart stack already used by src/components/bar-chart.tsx
   (victory-native), with an optional second (comparison) series and an optional band if section 5 needs one,
   accessibilityLabel summarising the data, axis labels as Text outside the canvas.
2. src/components/bar-chart.tsx: optional `target` prop (a reference line), existing callers unchanged.
3. src/skin/badge.ts (or where Badge variants live): `success` and `warning` variants from semantic tokens.
4. src/hooks/use-pull-refresh.ts: RefreshControl state around one or more query refetches (spinner only for a pull,
   not for background refetches).
5. docs: add them to docs/components.md where components are listed.

Do not touch src/lib, src/i18n, src/features, src/screens (other work runs there).
Done means `pnpm format:check && pnpm check` passes. Report the exact exported signatures and files changed.
