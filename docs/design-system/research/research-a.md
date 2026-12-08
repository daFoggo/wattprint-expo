# Mobbin research A: energy and money (2026-12-08)

Source: Mobbin MCP, iOS only (the tool offers `ios` and `web`, no Android), deep mode, 17 searches, every image inspected. Builds on mobbin-research.md (Mobbin notes, deleted 2026-12-08) and mobbin-finance.md; refs already cited there (Octopus week bars, Copilot budget bars, Monzo burn-down, bunq prediction, Origin, Revolut Spent) are reused only where they answer a new screen. All links are `https://mobbin.com/screens/<id>`. Sense anchors come from the frame map in `inputs.md`; frames were not reopened.

Energy catalogue is thin (Octopus, Rivian, Tesla, Starlink only). Strongest material is health, fitness and money apps.

---

## 1. Đang dùng (Now)

- **Sense anchor:** 01-05 (hero "used so far today", power bubbles, live W pill, TODAY timeline). Keep: the sentence-style hero, the live W pill, the vertical on/off timeline. Drop: bubbles that imply control.
- **Web content:** weather pill, alerts with feedback, device mix (Hôm nay / 7 ngày), bill summary, device log 24h.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Header / eyebrow | [Oura Today](https://mobbin.com/screens/6b2d9662-daa9-40d6-b2be-a7d5f39aa3de), [Oura arc hero](https://mobbin.com/screens/7ff0dafd-7d45-4d6c-bf94-f2d926bd0288) | Small icon + title + coloured status word ("GOOD", "GOAL REACHED") above a big number; card tappable with chevron | Photo backgrounds, serif headline |
| Hero number (W now + VND today) | [Starlink Power draw](https://mobbin.com/screens/6bef1263-c4dd-45ce-b6c4-0fbc73d36ab1), [Rivian Energy](https://mobbin.com/screens/4df8142b-b9da-44bf-8ad1-e3571ef960ed) | Two stat columns "Average / Current" with unit `W` small, one thin live trace under them; "Synced at HH:MM" caption | Dark-only theme |
| Device mix | [Rivian donut 0.9 kWh + 4 icon legend](https://mobbin.com/screens/4df8142b-b9da-44bf-8ad1-e3571ef960ed), [Commons category bars](https://mobbin.com/screens/93f6a395-093d-421d-b105-2f4afaea4205), [Plum Spend Tracker](https://mobbin.com/screens/1676c328-6b4a-45f6-bae7-06c3ec1ed157) | Donut with total in centre + 2x2 icon/kWh legend, or icon + name + thin share bar + % + VND; Hôm nay / 7 ngày as 2 chips | More than 4 slices; coloured per-category fills (use one emerald ramp) |
| Today timeline | [Oura Timeline](https://mobbin.com/screens/15588355-fb46-46b0-893d-f2197a1235f1), [WHOOP My Day](https://mobbin.com/screens/551ef701-ece4-4ed7-882d-d1439f7c74dc), [Forest Timeline](https://mobbin.com/screens/109be5af-6adf-4c93-9a14-76a8c86ecffe) | Left rail with dots, time range top-left of each rounded row, icon + 1 metric per row; icon tile with value + start/end times on the right (WHOOP) | Add tag/activity chips, emoji illustrations |
| Alerts entry | [Coinbase notifications banner](https://mobbin.com/screens/8c5f4587-013c-4ce5-8cea-19ed6bf38512), [Cleo Notifications](https://mobbin.com/screens/a4d7c5bf-fd3f-4f4b-855c-1030f40182e5) | One dismissible card "N cảnh báo mới" with chevron; bell badge in header | Promotions tab, marketing banners |
| Status vs usual | [Apple Health Highlights "on track"](https://mobbin.com/screens/92cf868c-3d1c-434b-aba1-ea52a196e03a), [Opal peers card](https://mobbin.com/screens/ff0db889-bc41-4598-839a-f019972b8563) | Sentence + Today vs Average pair ("1,700 vs 1,700") for the "vs thường lệ" line | Streak/flame counters |
| Day-scoped chart with now marker | [MyDyson Temperature](https://mobbin.com/screens/2a7ad3f0-a0bc-4280-8aec-227431689f38) | Vertical hairline at "now", faded future, Hôm qua / Hôm nay tabs above | Red thick line |

Style: line icons ~1.5px, rounded 16-20px cards on dark or soft grey, hero number 48-64px light/medium weight with small unit; one accent per screen.

---

## 2. Thống kê (Statistics)

- **Sense anchor:** 09-10 (COMPARE neighbour bar, USAGE this vs last cumulative), 11-13 (Meter Min/Hour/Day/Week/Month segmented). Keep: segmented range switch, cumulative-vs-last line, 3-band peer bar with YOU marker.
- **Web content:** room spend, bill forecast (see 3), power chart 24h/7d/30d/90d vs thường lệ, week/month compare, cycle cumulative, daily trend + 7d avg, standby, peers vs median.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Range segmented control | [Apple Fitness D/W/M/Y](https://mobbin.com/screens/45db90e7-9f96-40f0-8587-42828684f1a6), [WHOOP Trend View W/M/6M](https://mobbin.com/screens/99732238-c1bc-4947-b27e-edfe45ad17c6), [Octopus range dropdown](https://mobbin.com/screens/5167fdc6-69fe-4e47-a868-efd95666cfb5) | Pill track with one filled thumb; label "AVERAGE" + number + date range with prev/next chevrons beneath | Octopus' dropdown + calendar button (two controls) |
| Hero + delta chip | [WHOOP Trend View](https://mobbin.com/screens/99732238-c1bc-4947-b27e-edfe45ad17c6), [Oura Trend detected](https://mobbin.com/screens/cc9ab49f-6e69-423c-bda9-07a86ae647fd) | Avg value, small amber chip "32% vs. prior week", one plain sentence below the chart; Oura card adds a red trend arrow + short text | Medical-style paragraphs |
| Week vs month compare | [Strava Relative Effort](https://mobbin.com/screens/fff0b506-9862-44e7-80a9-e1e447d404d9), [Noom Health](https://mobbin.com/screens/5398d721-0769-4b79-9143-52f1c87fe9ba), [Brick weekday rhythm](https://mobbin.com/screens/f882fb06-1abf-4b3f-97a3-05a3272214b0) | Black line = this week, grey = last week, scrub dot; lilac band for "usual range"; horizontal weekday bars for pattern | Two stacked line charts (adidas) |
| Cycle cumulative | [Copilot staircase vs line](https://mobbin.com/screens/da918ea9-125e-4db9-b9da-b037affb92d0), [Monzo burn-down](https://mobbin.com/screens/b133d628-fd50-4d2f-8f6c-75739d474379) | Step/area to today, dashed continuation, label rides the line | Table of monthly metrics under it |
| Daily trend + 7d avg | [Oura Activity goal completion](https://mobbin.com/screens/cc9ab49f-6e69-423c-bda9-07a86ae647fd), [Brick Monthly Activity](https://mobbin.com/screens/f882fb06-1abf-4b3f-97a3-05a3272214b0) | Faint bars + one red/accent avg line; dashed horizontal with "AVG" tag pill | 400% axis labels |
| Standby | [WHOOP Behavior Insights](https://mobbin.com/screens/773075e9-a249-47ee-a546-5b2b5ed51fea), [Starlink power draw](https://mobbin.com/screens/6bef1263-c4dd-45ce-b6c4-0fbc73d36ab1) | Row = label + centred zero-line bar (green helps / amber hurts) + signed %; a flat low-W trace with plain "what is standby" box | HURTS/HELPS legend jargon |
| Peers | [Commons You vs the World](https://mobbin.com/screens/98dbc571-d930-44fa-9860-3b79dbc8ef9b), [Tonal distribution](https://mobbin.com/screens/867b652a-c1f5-46c9-bd29-a8c0818e71d8), [Opal peers](https://mobbin.com/screens/ff0db889-bc41-4598-839a-f019972b8563) | Distribution curve with one dashed marker + avatar dot, headline "thấp hơn X% nhà tương tự"; or 2-4 labelled bars "Bạn / Trung vị" | Gender/age dropdown, Garmin arrows and instruction overlay ([Garmin](https://mobbin.com/screens/dc53758b-cfb8-4b1b-8180-734738190044)) |
| Room spend | [Wise Spending](https://mobbin.com/screens/4c1c1130-02b5-4f97-b777-6595740c4096), [YNAB breakdown](https://mobbin.com/screens/f0d5659c-826e-46c9-b4d7-017be74f1d80) | Month dot-bars selector on top, then icon + name + VND + share bar rows with chevron to drill | Per-row colour coding |

Style: bars flat, 2-3 gridlines max, value labels only on selected bar, dashed = reference/forecast, solid = actual; tabular figures; delta chip is the only coloured text.

---

## 3. Forecast (end-of-cycle bill)

- **Sense anchor:** 09-10 (USAGE cumulative line), 24 (rate card). Keep: cumulative line with last cycle ghost; one rate/tier card. No Sense forecast exists, so this is the screen to design from outside refs.
- **Web content:** end-of-cycle kWh and VND, P10-P90 "8/10 khả năng", tier reached, vs kỳ trước, "Cách tính".

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Uncertainty as band | [Monzo "How your money could grow" (projection line + light "Likely range" fan)](https://mobbin.com/screens/4f4be597-6fa7-458e-a388-346907b2a011) | Two lines (low and central) with a pale filled wedge, end-dots with value, legend of 3 words, disclaimer in grey | Slider for deposits; 25-year scale |
| Uncertainty as range bar | [Apple Weather 10-day](https://mobbin.com/screens/c56345fa-fc98-445f-9a38-3c8b44297e28) | One pill per row: track = full scale, filled segment = low-high, dot = now. Best single-number-plus-range grammar for "X-Y đồng, tier N" | Weather icons |
| Forecast hero + sentence | [Cash App 7-day forecast](https://mobbin.com/screens/ff659acb-042c-426c-ab5f-e376c58325c6), [Buddy Projection](https://mobbin.com/screens/954010c6-f0ac-4410-a2ca-3457063ea7ef) | Plain-language paragraph under chart; collapsible "how it adds up" table (Cách tính) with dotted leaders | AI chat chrome, $-heavy table rows |
| Solid to dashed at now | [bunq Balance Prediction](https://mobbin.com/screens/f5ca0ce0-971b-4d41-a5e3-d957be27fbec), [Monzo Target](https://mobbin.com/screens/b133d628-fd50-4d2f-8f6c-75739d474379) | Solid actual, dotted forecast, ring marker at today, tip card below ("giảm dùng để không lên bậc") | Orange glow fill |
| Tier reached | [Public rebate arc (Tier 1-4 on a half-ring)](https://mobbin.com/screens/5c84c283-881a-4b20-8c77-623a133475b0), [Redfin slider with green-amber-red band](https://mobbin.com/screens/af24a9b8-c6eb-4097-ac80-c2f1f2ded4e3) | Centre value + tier nodes on an arc, or a flat gradient track with a thumb and 1-line warning | Half-gauge as hero (hard to label 6 tiers) |
| vs kỳ trước | [Copilot cumulative vs last month](https://mobbin.com/screens/da918ea9-125e-4db9-b9da-b037affb92d0) | One chip "+12% so với kỳ trước" | Second chart for prior cycle |

Recommended grammar: hero "~X đồng" (central), pill range bar "Y-Z đồng" with caption "8/10 khả năng", then the cumulative line with a pale fan from today. Do not show P10/P90 as two competing numbers.

Style: forecast tint = accent at 15% opacity, central line dashed, range label as a plain chip; avoid red unless tier is crossed.

---

## 4. Tiền điện (Billing detail)

- **Sense anchor:** 24 (Electricity Info: rate card, billing-cycle day, TOU periods). Keep: rate card with one warning line and grouped rows.
- **Web content:** cycle so far, today, forecast, cycle day x/y, "Lập kế hoạch tránh bậc N", 6-tier ladder (range, price, used, amount, VAT total), past bills with change, 12-month chart.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Cycle header | [Revolut Business "Charges this cycle" + date span + resets](https://mobbin.com/screens/3be8d668-c648-4422-b7d5-c543a318a09f), [Monzo "28 days to go · £24 per day"](https://mobbin.com/screens/b133d628-fd50-4d2f-8f6c-75739d474379) | Centred label, big VND, "ngày x/y" under it, per-day rate line | Pay-with row, invoice buttons |
| Tier ladder | [Shell tier progress + 4 pip bars](https://mobbin.com/screens/0cc16b1b-4f18-47ba-bba0-49d8f18cff36), [Public rebate arc](https://mobbin.com/screens/5c84c283-881a-4b20-8c77-623a133475b0) | Six segmented bars: full for passed tiers, partial for current, empty ahead; row below each = range, price, kWh used, VND; current tier highlighted | Gold/platinum badges, gamified copy |
| Progress to next tier | [Ahead usage bar "94% remaining"](https://mobbin.com/screens/dbee17fb-d099-432f-b798-8b920cc8a92c), [YNAB target "To Go"](https://mobbin.com/screens/4e8735a7-eb70-468a-8012-208ba6dacb44) | Single thin bar + "còn X kWh tới bậc N" under it | Check-circle "target met" celebration |
| Rows with dotted totals | [Buddy Projection list](https://mobbin.com/screens/954010c6-f0ac-4410-a2ca-3457063ea7ef), [YNAB Balance rows](https://mobbin.com/screens/4e8735a7-eb70-468a-8012-208ba6dacb44) | Label left, value right, hairline separators, last row bold for VAT total | Yellow highlight pills |
| Past bills | [Apple Wallet Balance Details](https://mobbin.com/screens/56f5fe00-69ba-4a5f-9b28-8ccca6315cbc), [Cleo Previous budgets](https://mobbin.com/screens/6a1cd49c-08b4-4126-9f04-ef5d31776506), [Shopee My Bills](https://mobbin.com/screens/32ce2a76-7723-403d-be85-c2498b42ffdc) | Row = doc icon + cycle name + date span + amount + chevron; show change chip on the right; section by year | Unpaid/Paid tabs (not applicable) |
| 12-month chart | [Mercury 3-month avg bars](https://mobbin.com/screens/4de25abd-3405-4777-8d93-9ad39f0ad5c6), [Wise month dots](https://mobbin.com/screens/4c1c1130-02b5-4f97-b777-6595740c4096) | Slim bars with selected month filled and "TB 3 kỳ" caption; month dot selector | Rolling table of metrics |

Style: money in tabular figures with `đ` small and thin-space thousands; tier colour ramp = emerald 20% to 100% rather than a rainbow.

---

## 5. Saving plan builder

- **Sense anchor:** 09-10 GOALS "Create Goals" card, 20 (settings sheet switches/rows). Keep: promo-style entry card; sheet with check button.
- **Web content:** up to 3 opportunities (action, kWh range, tier-avoid note), standby slider, sticky summary (kWh, VND, "Không lên bậc", start date, Bắt đầu).

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Pick-up-to-3 list | [Noom Habit Stack (3 numbered cards + "Start all challenges")](https://mobbin.com/screens/5919bb3c-7f19-4fe7-bfff-8eb14ade08fa), [Finch goals list](https://mobbin.com/screens/75c0006a-8e29-4db7-bbc6-7bcf3d6c7655), [Headspace radio rows](https://mobbin.com/screens/5a79a6c5-b91b-4f8b-9e09-548b02af15b7) | Numbered cards: eyebrow benefit, bold action, 2 meta chips (kWh range, duration); trailing round check; disabled 4th | Photos/emojis, "seeds" currency |
| Selection counter | [Tiimo "Choose at least one to begin"](https://mobbin.com/screens/c6ae3650-762d-41f8-af89-100e55011f0f) | Button label doubles as state: "Chọn ít nhất 1" then "Bắt đầu (2/3)" | Chip cloud layout |
| Per-action impact | [WHOOP Behavior Insights (+10% bar)](https://mobbin.com/screens/773075e9-a249-47ee-a546-5b2b5ed51fea), [WHOOP Behavior Goal](https://mobbin.com/screens/059fa94e-a633-42c3-accc-697d36f8ddf1) | Small signed impact + bar per item; "-3% Members like you" as a social-proof tag; days-per-week 1-7 square pickers if frequency is needed | Orange switch + checkbox per row |
| Standby slider + live result | [Rocket Money tick-ruler "$310 / month · 6% of income"](https://mobbin.com/screens/ecabb766-7e60-4557-9ef5-0ba94e109e20), [Lightyear calculator](https://mobbin.com/screens/cfc2c6e7-f5ec-4666-955a-a3d1ca5c1747), [Plum earn slider](https://mobbin.com/screens/f0c76a39-c635-472d-8f55-a88135e3faa5) | Result number above, slider below, derived chip ("= x% hoá đơn"), disclaimer line | Assumptions accordions |
| Sticky summary | [Noom Habit Stack CTA](https://mobbin.com/screens/5919bb3c-7f19-4fe7-bfff-8eb14ade08fa), [Runna "plan nearly ready"](https://mobbin.com/screens/60345c9d-a729-41e9-8b1e-b4e8821cf7a6) | Bottom bar: "Tiết kiệm ~X kWh · Y đồng" + tier-safe line + primary Start; spec lines (duration, targets) above in grey | Hero photo |
| Range on savings | [Monzo likely range](https://mobbin.com/screens/4f4be597-6fa7-458e-a388-346907b2a011) | Show savings as "A-B kWh" using the same fan/range pill as the forecast | Single-point promise |

Style: cards 20px radius, selected = 2px accent outline plus filled check; numbers in the summary are the largest type on the screen.

---

## 6. Saving dashboard (running plan)

- **Sense anchor:** 09-10 GOALS card, 06-08 USAGE month bars. Keep: one hero progress and a bar chart; no device control.
- **Web content:** goal progress, day x/y, actual vs expected, this week's results, tasks this week, views Từng việc / Theo tuần / Theo ngày, hold-to-stop, new plan.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Goal hero + days left | [Cleo Savings card "61 days left · 1% progress"](https://mobbin.com/screens/75caba83-f731-4148-9ad4-f25fd5fead74), [Duolingo Quest header](https://mobbin.com/screens/0b1b367c-1d8c-493f-8d77-d1d895ae613d) | Coloured card with big "kWh saved of goal", thin white progress bar, "ngày x/y" left and "% " right, Saved/Pending legend | Mascots, cartoon header |
| Actual vs expected | [WHOOP Plan Overview (bars + dashed GOAL line, 0/7 ring)](https://mobbin.com/screens/6a60b3ef-32e9-4a59-80a4-bc1a1db61685), [Strava Relative Effort](https://mobbin.com/screens/fff0b506-9862-44e7-80a9-e1e447d404d9) | Day columns up to today, dashed expected line, goal tag pill, caption with current average | Future days drawn as empty bars |
| Weekly tasks | [Noom Your challenges (active/completed)](https://mobbin.com/screens/91a378f3-09df-41ee-8366-1311f02b72d3), [Finch Weekly Milestones](https://mobbin.com/screens/9ecb7f36-b877-4095-afe1-8b876f9ee18f), [Rocket Money goals](https://mobbin.com/screens/62949335-6a31-46a5-a277-346f03216608) | Rows with 4 diamonds/dots for progress, green bar for each item; separate "Đang chạy / Xong"; read-only status instead of "Did it today" button | Tap-to-complete (app cannot verify user action; auto-derive from meter) |
| Week selector | [pliability Weekly Progress M-S pills](https://mobbin.com/screens/14f9ff2c-ac1a-47c4-a64f-67b6174c06bf), [Todoist Daily/Weekly/Karma](https://mobbin.com/screens/e9a360e1-5dc6-4efd-a0dd-d9de9ee94a9f) | 7 day-pills (filled = done) for Theo ngày; 3-segment control for the three views | Karma, trophy ring |
| Weekly result | [Strava Goals "Current / To go"](https://mobbin.com/screens/bca08230-c2f1-40aa-9da0-701edc3934e7) | Two small stats under a ring; "Last 12 weeks" expander | Plain white list |
| Stop plan | [Opal "Hold to Leave"](https://mobbin.com/screens/e187ab82-450c-4625-8592-e6df33f395a3), [Lyft Confirm cancellation (states what you lose)](https://mobbin.com/screens/aa1d32ab-eeb5-48b7-a7a6-bbd0a6ef7f9e), [Blue Apron](https://mobbin.com/screens/26efd16a-815a-4ec1-8656-fdd3875c4233) | Bottom sheet: icon, one line of consequence, hold-pill primary, text "Thôi" below | Red full-bleed gradient, guilt copy |

Style: progress bars 6-8px, rounded caps; ring only for single-percent; dashed = expected; no confetti.

---

## 7. Plan history and record

- **Sense anchor:** none direct; closest is 06-08 USAGE month bars and 14-15 flat rows. Keep: flat list rows with icon, name, one value.
- **Web content:** verdict badge (Đã tiết kiệm / Dùng nhiều hơn / Chưa rõ), date span, kWh delta; record with daily actual vs expected.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| History list | [Garmin Past Challenges](https://mobbin.com/screens/8522bc25-c9d2-42d4-a13c-336bd5215bdf), [Riot Match History](https://mobbin.com/screens/495817f9-46b4-4b14-af84-6938477ea7fd), [Speak Lesson History](https://mobbin.com/screens/bc2afcb3-8df0-4820-b1c1-1e54b6d561bb) | Row = title, date span, right-aligned verdict chip (Victory/Defeat-style), chevron; "Incomplete" as grey text for Chưa rõ | Game art, star ratings |
| Verdict badge | [Oura Strength / Opportunity pills](https://mobbin.com/screens/22f7020c-3c39-48fc-9e8c-c64cd071f1b4), [WHOOP "Positive" chip](https://mobbin.com/screens/99732238-c1bc-4947-b27e-edfe45ad17c6) | Small tinted pill: green Đã tiết kiệm, amber Dùng nhiều hơn, grey Chưa rõ; always with text, never colour alone | Medals/trophies ([Chipotle](https://mobbin.com/screens/471448da-f2c6-456d-b014-d760464711af)) |
| Record header | [pliability "3 of 3"](https://mobbin.com/screens/6ac41af4-704c-4da8-b457-206b90966869), [Oura trend card](https://mobbin.com/screens/cc9ab49f-6e69-423c-bda9-07a86ae647fd) | Big "-X kWh" delta, one sentence verdict, then daily actual vs expected bars with dashed line | Video thumbnails |
| Summary across plans | [Noom completed list](https://mobbin.com/screens/91a378f3-09df-41ee-8366-1311f02b72d3) | "Đã xong" section below "Đang chạy" | Seeds/points |
| Empty state | see Alerts section empties | Plain line "Chưa có kế hoạch nào" + CTA | |

Style: verdict chips 12px caps/medium, tinted background 12-15%, no icons inside the chip.

---

## 8. Alerts (fired list, add form, watch list)

- **Sense anchor:** 20 (device settings sheet: switches, "Add custom alert"), 23 (sheet with X / check, labelled selects). Keep: sheet header with X and check, switch rows for auto-alerts.
- **Web content:** add alert (template, device, threshold, repeat, preview), fired list (ack, feedback), auto-alert switches, watch list with threshold, last fired, cancel.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Fired list | [Coinbase Notifications (filter chips, swipe Preferences/Dismiss)](https://mobbin.com/screens/8c5f4587-013c-4ce5-8cea-19ed6bf38512), [Cleo Alerts tab with date groups](https://mobbin.com/screens/a4d7c5bf-fd3f-4f4b-855c-1030f40182e5), [eBay row with coloured label + time](https://mobbin.com/screens/117210f0-81f5-4774-9acb-cf236649d713) | Date-grouped rows, bell icon tile, 1-2 line text with coloured delta, time right; swipe = Bỏ qua; label word on top ("CẢNH BÁO CÔNG SUẤT") | Marketing cards and banners |
| Feedback | [Venmo primary + "Not now" pair](https://mobbin.com/screens/c822dfa2-e40a-4d8c-9acf-85438744ec55), [Cleo "See my insights" outline button](https://mobbin.com/screens/a4d7c5bf-fd3f-4f4b-855c-1030f40182e5) | Two small outline buttons under the row "Hữu ích" / "Không phải bất thường" | Full-width filled buttons per row |
| Add form: number first | [Plum "292.75 · 5% lower than current" + -10/-5/+5/+10 chips](https://mobbin.com/screens/9ec813d0-3afc-4489-b0f2-e6ff850fea34), [Coinbase Moves above/below + target](https://mobbin.com/screens/3a8d94bb-672c-4258-8dca-808cb11fcf73), [Kraken chart + stepper](https://mobbin.com/screens/b1b9a9a6-b7c9-43e2-a7e4-37261e441d63) | Huge threshold number, derived "so với hiện tại" sentence as live preview, preset % chips, 2-option segmented (vượt / dưới), unit tag in the field | Full custom keypad (use OS numeric) |
| Add form: options | [Microsoft Copilot sheet (goal chips + alert for N months)](https://mobbin.com/screens/ce1c6d57-dae6-47f6-8985-f588d8ee4e51), [Mindtrip price alert](https://mobbin.com/screens/ec51253a-5839-4efe-95ef-762d304faad7), [Klarna target price sheet](https://mobbin.com/screens/3158f500-8f57-4162-a823-ab002de0e51f), [Binance form with frequency select](https://mobbin.com/screens/318f28da-f994-4897-b5da-94c045e0bb0c) | Bottom sheet: template/device selects, threshold, repeat as 3 chips (một lần / hằng ngày / luôn), full-width dark CTA; footnote on how often it pings | Long single-page form like Binance |
| Confirm + channel | [Wise Confirm your alert details (Email/Push switches)](https://mobbin.com/screens/8904e0af-7b69-4551-803f-749a133cb93a) | Plain-language summary line "Báo khi ... vượt 1.200 W", then switches | Green CTA |
| Auto-alert switches | [Wise switches](https://mobbin.com/screens/8904e0af-7b69-4551-803f-749a133cb93a), [Oura Tags row](https://mobbin.com/screens/15588355-fb46-46b0-893d-f2197a1235f1) | Row = title + 1-line sub, switch right | Sub-sub-settings |
| Watch list | [Lightyear Price alerts (ticker / All segment)](https://mobbin.com/screens/ca708dab-2a81-45c4-8f90-a06261052832), [Binance tips under empty](https://mobbin.com/screens/69a1cbc1-e49d-46b3-9636-0e2253e1f289) | Two-segment filter ("Thiết bị này / Tất cả"); each row: device, threshold, "Lần cuối: ...", swipe to cancel | Auto-expire text unless real |
| Empty state | [Crypto.com "No Alerts" + one CTA](https://mobbin.com/screens/b9488f83-d9bc-42b0-bff0-803108a39857), [Trust Wallet "Your alerts will appear here"](https://mobbin.com/screens/cbd75653-d349-410b-9a86-6ce37e773204), [Woolworths Watchlist](https://mobbin.com/screens/cbbd2e97-3869-4acd-98e8-165e6ac9e010) | One small icon, 1-line message, one primary button; header "+" mirrors CTA | 3D mascots, 3-line explainers |

Style: sheet = grab handle, X left, title centre; threshold number 48px; chips 36px height, 12px radius.

---

## Cross-screen patterns

- **Hero first**: one big number (tabular figures, small unit), status word or delta chip beside it, a single chart below; everything else behind a chevron row (Oura, WHOOP Trend View, Apple Health).
- **Reference line vocabulary**: solid = actual, dashed = expected/forecast/goal, pale fan = uncertainty, faint grey = last period; the same grammar on Thống kê, Forecast, Dashboard.
- **Range as pill track** (Apple Weather) for P10-P90 and kWh saving ranges; never two raw numbers.
- **Segmented range switch** with prev/next date arrows beneath the hero (WHOOP, Apple Fitness); chips, not dropdowns.
- **Rows**: icon tile + name + sub-line + right value + chevron, hairline separators, 56-64px; swipe for Bỏ qua/Huỷ rather than inline buttons.
- **Status chips** are tinted text pills with words (Đã tiết kiệm, Dùng nhiều hơn, Chưa rõ, Nhiều hơn thường lệ); colour never alone.
- **Sheets for forms**: grab handle, X, big number first, derived sentence as live preview, one dark CTA (Plum, Coinbase, Wise).
- **Read-only honesty**: replace "do it" buttons (Noom "Did it today", Opal timers) with auto status derived from meter data; hold-to-confirm only for stopping a plan.

## Open questions

1. Tier ladder: six segmented bars (Shell style) or one vertical stepped list? The bars read faster; the list fits price and VAT columns better.
2. Forecast range: pale fan along the line (Monzo) or a pill range bar (Apple Weather) as the main visual, or both with different sizes?
3. Peers: distribution curve (Tonal) needs enough homes per cohort; is the seeded data large enough or should it fall back to 3 bars?
4. Weekly plan tasks: auto-derived completion from meter data needs a rule per action; which actions can be verified (standby yes, "turn off AC at night" maybe)?
5. Mobbin has no Android and no energy apps beyond Octopus, Rivian, Tesla and Starlink; accept iOS references and adapt to Material only for sheets and switches?
