# Report: full mock app (Task 12)

Emulator, vi, 2026-12-05. Screenshots: `shots/<name>-{light,dark}.png`. Words = visible text on the first screen,
status bar and tab bar excluded.

| Screen | Shot | Words | Budget |
| --- | --- | --- | --- |
| Now | now | 43 | 47 |
| Money | money | 45 | 46 |
| Wappi | wappi | 65 (with one answer) | ≤ 12 per row |
| Stats | stats | 23 | 40 |
| Devices | devices | 69 | name + 1 line per row |
| Device detail | device-detail | 34 | 35 |
| Bill | bill | 25 (was 76) | 40 |
| Bill history | bill-history | 48 | none |
| Plan | plan | 39 | 40 |
| Plan history | plan-history | 17 | none |
| Plan record | plan-record | 45 | none |
| Alerts | alerts | 45 | ≤ 12 per row |
| New alert | alerts-new | 86 (includes the screen behind the sheet) | none |
| Peers / standby / rooms | stats-* | 8 / 15 / 24 | 40 |
| Settings and sub-screens | settings* | 25 to 97 | ≤ 12 per row |
| Unknown route `/energy` | not-found | 13 | none |

## Fixed during the final pass

- Android clipped the last word of content-sized text: `plugins/with-android-text-bounds.js` (needs a native rebuild).
- Stats header missing without a home; peers wording for more/same; Now daily line.
- Plan and alert mock writes expired from cache; plan chart had no legend; sample records had no actions or devices.
- Money forecast column shows the spent part; device activity chart is stepped.
- Wappi did not scroll to a new answer (scroll ran before the native height updated).
- Bill: the tier table is collapsed behind its title.
- Avatar initials clipped at 200% font.

## Not verified

Physical phone, iOS, Google sign-in, Wappi input with the keyboard open (the emulator never showed its keyboard),
web parity at localhost:11092 in this pass.
