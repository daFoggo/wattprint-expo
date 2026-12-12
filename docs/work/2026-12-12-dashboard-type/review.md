# Review: dashboard treemap and type

Base `f93a8fd`. R1 (full, sdlc:reviewer) Snapshot `61c03c11201ad7cf0a95c9d2951c6c45f77193a7`.

| Finding | Status |
|---|---|
| Must: Paper Mono lacks ơ, ư and U+1EA0-1EF9 | Fixed: the owner chose Allo only, Paper Mono removed |
| Must: treemap tiles can be too thin to read or tap | Fixed: split ratio held to 0.25-0.75, test on minimum size |
| Should: CalendarDaysIcon on the bill-forecast row is outside the spec | Kept: part of the owner's consistency request |
| Should: design docs out of step | Fixed |
| Minor: Allo files share one name table | Fixed: family Allo, one PostScript name per weight |
| Minor: treemap label lacks the share; all-under-6% shows one tile | Fixed |

Added after R1 on owner feedback: warning colour (amber to orange, `warning-strong` for text), rounded pressed
rows. Their re-review is the scoped round of the next commit.

## Scoped review of the post-R1 changes (2026-12-12): must 0, should 1, minor 4

Owner requests in chat that this delta delivers (the record the reviewer asked for):

- Alerts and anomaly entries as rows that open a sheet, not banners and paragraphs; alerts merged into the 24 h list.
- Device detail: the alerts row under the hero card instead of a header menu.
- Stats day view: the delta covers the same 24 h the chart shows; the grey P10-P90 band dropped (it squashed the line).
- Plan card must carry information: forecast bill and tier. Ruling: no forecast means no plan offer on Now, the same condition the Money tab already uses (cost if wrong: one entry point missing until readings arrive).
- Device icons coloured by the appliance type's power class (fixed table); red only for severe alerts.
- Money and devices tab icons; list icons in the system green; pressed rows full bleed with soft full-width dividers.

Minors fixed: daily-home anomaly rows show the day only; AlertSheet signal tests; doc lines; DeviceMix small-devices test.
