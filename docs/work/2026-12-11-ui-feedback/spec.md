# UI feedback of 2026-12-11 (lane M)

Base: commit 3cacc75. The owner's words are the requirement.

1. **Tab bar (Android):** a floating capsule with nothing drawn behind it; it never collapses on scroll (iOS too: the complaint is the collapse animation,
   so the system bar's minimise-on-scroll is off).
2. **Design system and the home:** Geist, flat cards, little text. Sense-style bubbles and a copy of the web card
   were both rejected by the owner. The home now follows the design system alone: the big number first, one alert
   banner, a "by device" card (one sentence, a donut in the four chart colours, the three biggest devices and
   everything else, today or 7 days, slice touch and legend toggle), then today's activity. No total-watts chip
   (the owner asked to drop it).
3. **Wappi:** animated like the web (`wattprint-nextjs` ui-patterns `wappi.avatar.json`, `features/copilot/moods.ts`):
   same states, gestures on a state change, the latest answer keeps moving, others settle after 3 s, reduced motion
   shows a still face. The tab-bar icon stays a static PNG.

## Areas of concern

- `@bible-strong/avatar-core` is ESM-only and validates with Ajv; the app runs it under Hermes (checked on the
  emulator) and Jest maps its entry by path.
- Frame loop cost: every frame re-renders one SVG; several avatars can be on a chat screen.
