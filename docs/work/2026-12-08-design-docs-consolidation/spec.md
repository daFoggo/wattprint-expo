# Design docs consolidation and Wappi tab size

Lane M: a 24 to 40 dp size change in one component plus doc and mock moves; no new logic.
Record: none. Follows the floating tab bar change (`docs/work/2026-12-08-floating-tab-bar/`), still uncommitted.

## Restatement

- Goal: one design system for the mobile app, in one folder, matching the app's new floating tab bar.
- Problem: the Wappi avatar in the tab bar was too small; the mock gallery drew the tab bar outside its screen frame;
  design system copies were spread over three places (v1 mock, v2 mock, an HTML demo in this repo, Mobbin notes).
- Location: the user corrected it after R2: the folder lives in this repo, `docs/design-system/`, not in the
  parent project folder (which is not a git repo).

## Requirements

1. Wappi tab icon in `src/components/floating-tab-bar.tsx` is 40 × 40 dp (wappi-idle.png, face about 22 dp, level
   with the 24 dp symbols). Checked on the Android emulator.
2. One folder holds the design system: `docs/design-system/` in this repo, with index.html
   (screen mock), gallery.html (sticker sheet), DESIGN.md, tokens.css, components.css, charts.js, vendor/,
   research/, wappi-render.mjs, wappi-idle.png (copied from `assets/images/wappi-idle.png`). Every relative
   link and `href` inside the folder resolves.
3. Deleted, as the user approved: v1 in docs/mockups-mobile/ (parent folder, all files), the empty
   docs/mockups-mobile/v2/, docs/design-system/wattprint-design-system.html in this repo, and
   docs/work/2026-12-08-design-system-rebuild/ in this repo.
4. Mock matches the app's tab bar:
   - gallery Screen anatomy draws the capsule inside the frame (296 × 52, bottom `max(safe area, 16)`, content keeps
     84 at the bottom); gallery Navigation shows the expanded and collapsed bar;
   - the Wappi tab is the avatar image (`img.wappi-tab`, 40 × 40), not the `forum` glyph, in gallery.html and in
     the `tabbar()` builder of index.html;
   - components.css `.device-screen > .tabbar` sits 24 above the frame bottom, `.screen:has(~ .tabbar)` pads 92,
     fade stop 30%, `.tabbar.collapsed` is 52 × 52;
   - DESIGN.md layout, shadow/fade and Navigation lines describe the same bar, and its intro lists the folder.
5. No stale pointer: `docs/design-system.md` links the folder as the visual source; README's Structure tree lists
   it; the floating tab bar's spec, intent and component comment point at `docs/design-system/DESIGN.md`;
   `scripts/docs-links.test.ts` checks DESIGN.md and research/ (repo-root paths, no deleted files in backticks);
   ESLint ignores the folder (browser scripts of a static mock). .claude/launch.json in the parent folder serves
   it as `design-system` on port 11121 and the `design-mocks` entry is gone.
6. Historical records keep old paths as written (`docs/work/2026-12-05-mobile-full-mock/*`).

## Visual evidence (Browser pane, `http://localhost:11121`)

Screenshots in `C:/Users/Foggo/AppData/Local/Temp/claude/s/333388422317/scratchpad/shots/`:
`gallery-tabbar.jpg`, `gallery-screen-anatomy.jpg`, `mock-wappi-light.jpg`, `mock-now-stats-dark.jpg`.
Page check: index.html has 22 frames, 5 `img.wappi-tab`, 0 broken images; gallery has 3 `img.wappi-tab` at 40 px.

## Areas of concern

- index.html is 600 KB (the generated Wappi SVG symbols). Copying them into gallery.html would double that, so
  the tab uses the app's 928-byte PNG instead; mock mascot art (SVG) and tab avatar (PNG) are different sources.
- gallery.html icon list still includes `forum`; it is a glyph in the icon set, not the tab.
- DESIGN.md names `npx -p @google/design.md designmd lint DESIGN.md`; not run here (it downloads a package).
- iOS NativeTabs not run (Windows machine).
