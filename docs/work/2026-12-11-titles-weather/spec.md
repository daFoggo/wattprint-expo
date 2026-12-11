# Card titles, section labels, weather pill, avatar size

Lane M (new logic: the weather mood mapping). Base: `5e3f5ef`. Requested by the project owner on 2026-12-11.

## Requests (owner's words, shortened)

1. The bell and the avatar in the header are different sizes.
2. Card titles such as "DỰ KIẾN CUỐI KỲ" and "THEO THIẾT BỊ" look small and ugly, and they do not look centred
   against the chevron button. Keeping the green is fine.
3. Title blocks are not uniform across screens.
4. The weather button sits in the same row as the "so với thường lệ" badge. Move it somewhere tidy and make it
   more eye-catching, for example a background colour that follows the weather, as on the web. A full-width card
   was tried and rejected: too big, worse than the old chip.

## Decisions

| Item | Decision | Reason |
| --- | --- | --- |
| Avatar | `Avatar size="lg"` (48 dp) in the header | Matches the 48 dp `RoundIconButton` of the bell |
| Card title (`EyebrowCard`) | 18/600 `primary-strong`, sentence case, `accessibilityRole="header"` | Owner: uppercase 12 px looks small; green kept |
| Chevron | 32 dp circle; the 48 dp target overhangs the row (`-my-2 -mr-2`) | The circle sits on the card edge and centres on the title line |
| Section labels above lists | New `SectionLabel`: 14/600 `muted-foreground`, sentence case; replaces 10 hand-written uppercase labels | One style everywhere |
| Badge | `BadgeText` 14/600, sentence case | Same uppercase problem as the card titles |
| Actionsheet section header skin | Drop `uppercase`, 14 px | Same rule; vendored and unused today, so nothing on screen changes |
| Weather | `WeatherPill`: 36 dp pill inside a 48 dp target, beside the first line of the Now headline; Material symbol and `/15` tint per sky mood | Out of the badge row, compact, colour like the web card |
| Mood colours | Tokens `--weather-{clear,night,clouds,rain,storm,snow,mist}`: Tailwind 600 light, 400 dark (snow 300), the web palette | Tokens only (design-guard); same palette as web |
| Mood mapping | `weatherMood(code)` from the OpenWeather icon code, same rules as web `mood()` | Web parity |
| Sheet | Top line `temp° · Description` and the wettest hour in the next 12 h, then the hourly list | The pill shows only icon and temperature |

## Requirements

- R1 Header bell and avatar both render at 48 dp.
- R2 No `uppercase` class remains in `src/screens` or `src/components` outside `src/components/ui`.
- R3 `weatherMood` maps `01d` clear, `01n` night, `02`–`04` clouds, `09`/`10` rain, `11` storm, `13` snow,
  `50` mist, anything else clouds.
- R4 The weather pill has a button role and the label `temp° · description`; pressing it opens the hourly sheet.
- R5 With no readings the pill shows inside the empty state, as the chip did before.

## Areas of concern

- The weather tint on `bg-card` is decorative; the text on the pill is `foreground`, so contrast does not depend
  on the tint. Not measured per mood.
- `Weather` gains a `sky` field; every fixture that builds a `Weather` by hand must add it.

## Docs touched

`docs/design-system.md` (Badge, `EyebrowCard`, `SectionLabel`, weather tokens), `docs/design-system/DESIGN.md`
(capitalisation rule), `docs/design-system/components.css`, `gallery.html`, `index.html`.
