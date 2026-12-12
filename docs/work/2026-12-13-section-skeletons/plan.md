# Plan

**Standards:** `.claude/rules/ui.md`, `.claude/rules/data-layer.md`, `docs/design-system.md`.

| Task | Files | Proof |
| --- | --- | --- |
| 1. Primitive and guard | `components/states/`, `scripts/loading-guard.test.ts` | states test |
| 2. Tabs: Now, Stats, Money, Devices, Wappi | `screens/{now,stats,money,devices,wappi}` | their tests |
| 3. Other screens | `screens/{activity,alerts,auth,notifications,plan,settings}` | their tests |
| 4. Prefetch the other tabs once Now has data | `screens/now` | a test |
| 5. Rules | `.claude/rules/ui.md` | guard test |
