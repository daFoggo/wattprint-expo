# Research inputs (2026-12-08)

Base design: bản v1 Sense-style 4 màn (đã thay bằng `docs/design-system/`). Font: Geist. Brand: emerald `#0A9B54`.
Sense frames: `wattprint-fastapi/docs/references/sense/frames/01..24.jpg`.

## Sense frame map

| Frames | Sense screen | What it shows |
|---|---|---|
| 01-05 | Now | "You've used $5.86 so far today", power bubbles (Always On, Fridge, Other), live W pill, TODAY timeline of on/off events |
| 06-08 | Device detail (Stove) | big device icon, AVERAGE W + COST $/yr cards, USAGE month bars, POWER METER 24h, TIMELINE, ABOUT OVENS text |
| 09-10 | Dashboard | COMPARE neighbour bar (3 bands, YOU marker), USAGE this vs last month cumulative line, WATT CHECK promo card, GOALS "Create Goals", LABS |
| 11-13 | Meter | segmented Min/Hour/Day/Week/Month, full-screen red power trace, live W pill |
| 14-15 | Devices list | flat rows: icon, name, W + room, yellow "on" dot, toggles for smart plugs |
| 16-19 | Device detail (Fridge) | COMMUNITY NAMES radio list with %, "Keep it" button, USAGE, POWER METER, TIMELINE, ABOUT FRIDGES |
| 20 | Device settings sheet | Details/Manage segment, Show on Timeline switch, notification switches, Add custom alert, Merge, Report, Delete |
| 21 | Settings | grouped list with icons: Account, Security, Notifications / My Home, Electricity Info, Solar, Connected Devices, System / Appearance / Support, About |
| 22 | Connected devices | grouped list with section headers and status sub-lines |
| 23 | My Home form | sheet with X / check, labelled selects |
| 24 | Electricity Info | rate card with warning, Update Rate, Billing cycle day, Show cost switch, Time-of-use periods |

## Web screens to map (from `wattprint-nextjs/apps/dashboard`)

- **Overview**: weather pill; alerts with feedback (Hữu ích / Không phải bất thường); device mix (Hôm nay / 7 ngày); bill summary (current tier, kWh, next-tier threshold, vs thường lệ); device log 24h.
- **Statistics**: room spend this cycle (drill to device); bill forecast (end-of-cycle kWh and VND, P10-P90 "8/10 khả năng", tier reached, vs kỳ trước, "Cách tính"); power chart 24h/7d/30d/90d vs "Thường lệ"; week/month compare; cycle cumulative vs previous; daily trend 30d + 7d avg; standby W, kWh/yr, VND/yr; peers vs median of N homes.
- **Devices list**: icon, name, Bật/Tắt, W now, 7-day sparkline, today kWh, month kWh + VND; search.
- **Device detail**: name, room, on badge W; prev/next; stats (avg when on, peak, month kWh, month VND, yearly, share of home); days chart; run log 24h; 24h power; saving tip; 7-day forecast with range, confidence, causes, advice, "Thêm vào kế hoạch"; anomalies with feedback; watches (switch per event, level).
- **Bill**: cycle so far, today, forecast end-of-cycle with range, vs kỳ trước, cycle day x/y, "Lập kế hoạch tránh bậc N"; tier ladder (6 EVN tiers: range, price, used, amount, VAT total); past bills per cycle with change; 12-month chart.
- **Saving plan builder**: up to 3 opportunities (per-device action, kWh range, tier-avoid note); standby slider; sticky summary (kWh and VND saved, "Không lên bậc", start date, Bắt đầu kế hoạch).
- **Saving plan running (saving dashboard)**: goal progress, day x/y, actual vs expected chart, this week's results, "Việc cần làm tuần này", views Từng việc / Theo tuần / Theo ngày, hold-to-stop, new plan.
- **Plan history and record**: verdict badge (Đã tiết kiệm / Dùng nhiều hơn / Chưa rõ), date span, kWh delta; record with daily actual vs expected.
- **Alerts**: add alert (template, device, threshold, repeat, preview); fired list (ack, feedback); auto-alert switches; watch list with threshold, last fired, cancel.
- **Settings (Nhà)**: home name, type, area, occupants, bill cycle day; province; members (invite code, access level, remove, leave); join with code.
- **Account**: profile (name, email, edit, sign out); security links (password, 2FA, sessions); theme, language; delete account.
- **Notifications**: email permission; per-kind switches.
- **Privacy**: what is sent outside and to whom, AI detail level; retention; export; erase history (before date / all); delete data; how AI handles data.
- **Wappi (chat agent)**: history, new chat; empty state with suggestion chips; consent dialog; composer (text, voice suspended), privacy hold "Sửa / Gửi"; message with sources, SQL disclosure, follow-ups, speak, share; inline widgets (charts, tables).
- **Sign-in**: Google, email, "Demo" picker of seeded homes (read-only badge "Chỉ đọc").

## Mobile constraints

- Tabs: Đang dùng, Tiền điện, Wappi (center), Thống kê, Thiết bị. Alerts from the bell, settings from the avatar.
- Low text, one big visual per screen, uppercase eyebrow + round chevron cards (Sense grammar).
- The app does not control devices: no on/off toggles, no "do it now" actions.
- Money in VND, EVN 6-tier pricing, billing cycle (not calendar month).
- Already researched (do not repeat): mobbin-research.md (Mobbin notes, deleted 2026-12-08)
  and mobbin-finance.md in the same folder.
