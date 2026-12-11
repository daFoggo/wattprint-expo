# Review: GĐ 8, finish web parity

Budget: R1 full plus up to two scoped rounds. Base `b8bfe23`, R1 snapshot `e6863fa4376cafdc21b42ba00199dbd68bdc9068`.
The package includes the app half of the price fix (`../2026-12-11-price-per-kwh/`).

## R1 (full, Opus): fix 1

- **Should fix 1:** three docs still described deleted code (`docs/data-fetching.md` "answer from `mockResponse`",
  `README.md` `collapsing-scroll-view`, `docs/architecture.md` `coming-soon`). Fixed in those three places, plus a grep for
  every deleted name across tracked docs outside historical work records: no other hits. The guard for this pattern is
  `scripts/docs-links.test.ts` (backticked paths); names without a path are what slipped through.
- Declined by the reviewer, ruled by the executor: the rooms headline is the sum of device money at the cycle price, so it
  sits below the bill total. Ruling: keep it. The price spec accepts it, and the card is about rooms, not the bill. Cost if
  wrong: a user compares the two numbers and asks why they differ.

No R2: the only fix is docs (0 code lines), checked by the docs-links test and the grep above.

## Checks

| Check | Result |
| --- | --- |
| `npx expo-doctor` | 20/20 after `npx expo install` of 7 SDK 58 packages |
| `pnpm format:check && pnpm check` | exit 0, 149 suites, 1270 tests (after all fixes) |
| Native rebuild, emulator | build OK; icon, dark splash, Thiết bị and Tiền checked, no JS `E` lines (`../2026-12-11-expo-web-parity/status.md`) |
