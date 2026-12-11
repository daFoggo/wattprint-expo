# A direct way into the savings plan

Lane M (new branch logic on the Now screen). Requested by the project owner on 2026-12-11.

## Request

The savings plan is reachable only through other screens: a row inside the Money forecast card, or the "create"
button there when a forecast exists. A sixth tab would make the bar even and unbalanced around the centred Wappi
button. Find the best design.

## Options weighed

| Option | Verdict |
| --- | --- |
| Sixth tab | Rejected: even count breaks the centred Wappi slot; Material caps a bottom bar at five destinations |
| Header icon next to the bell | Rejected: a third round icon crowds the header and hides a goal behind a glyph |
| Segmented "Hóa đơn / Kế hoạch" at the top of Money | Rejected: hides the plan one tap deeper than today for most users, who open the app on Now |
| Goal card on Now (Apple Fitness rings, Google Fit goals, Sense goals sit on the home screen) | **Chosen** |

Mobbin was not used: the `mobbin:*` skills are not installed in this session. The choice rests on the patterns
named above and on the Material bottom navigation limit of five destinations
(https://m3.material.io/components/navigation-bar/guidelines).

## Design

A `PlanCard` on the Now screen, after the alert banner and before the device mix, built on `EyebrowCard` with the
title "Kế hoạch tiết kiệm" and the chevron to `/plan`:

- Plan running: the saved kWh against the target and a `Progress` bar (`planProgress`), one line.
- No plan: one line on what a plan does and a secondary `Button` "Lập kế hoạch" to `/plan/new`.
- Loading, error or no home: the card is not shown (the plan is an extra on Now, like the weather).

The Money entry stays as it is.

## Requirements

- R1 With a running plan, Now shows the plan card with progress; its chevron opens `/plan`.
- R2 With no plan (`null`), Now shows the card with the create button; it opens `/plan/new`.
- R3 While the plan query loads or fails, no plan card and no error on Now.
- R4 New strings in vi and en with the same keys.

## Areas of concern

- Now gains one more query (`planQuery`); it is already cached by Money, so no extra request after Money opened.
- A daily-detail home: plans still apply (the plan works on daily totals), so the card shows there too.
