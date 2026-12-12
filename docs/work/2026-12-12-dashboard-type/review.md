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
