# Dashboard treemap, fonts, small UI fixes (lane M)

Goal: the owner asked for these, while looking at the app on their phone.

1. "Now" shows today's device shares as a treemap (option G): percent, name, kWh; devices under 6 % merge into
   "Còn lại"; a tile is laid out with at least 10 % of the area so labels fit, figures stay true; a short tile drops
   the kWh line; the rest tile is not a button and must not look disabled; readable in light and dark. No icons, no
   drawing library. Week fallback when nothing ran today.
2. Fonts: Allo for text and figures, tabular figures for value columns (Paper Mono dropped by the owner the same day). No serif.
   Spaces inside a mono value must not be a full mono cell.
3. Vietnamese marks must not be clipped at large text sizes.
4. Notification icon is an inbox everywhere. The Wappi chat title is centred on the screen.
5. Citations: a raised number in the answer text; each cited source is its own chip under the answer, opening the
   sources sheet.
6. Small bold text renders at 600.

Areas of concern: nested Text inside values (tests and screen readers read the whole value); Android line height.
